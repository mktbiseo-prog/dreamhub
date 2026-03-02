"use server";

import { prisma, type ThoughtCategory } from "@dreamhub/database";
import { analyzeThought, generateEmbedding, cosineSimilarity } from "@dreamhub/ai";
import type { ActionItem } from "@dreamhub/ai";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { mockThoughts } from "@/lib/mock-data";

function isDbAvailable(): boolean {
  return !!process.env.DATABASE_URL;
}

// ── Validation ──────────────────────────────────────────────

const CreateThoughtSchema = z.object({
  title: z.string().max(200).optional(),
  body: z.string().min(1).max(10000),
});

const UpdateThoughtSchema = z.object({
  id: z.string().min(1),
  title: z.string().max(200).optional(),
  body: z.string().min(1).max(10000).optional(),
  category: z.enum(["WORK", "IDEAS", "EMOTIONS", "DAILY", "LEARNING", "RELATIONSHIPS", "HEALTH", "FINANCE", "DREAMS"]).optional(),
  tags: z.array(z.string()).optional(),
  isFavorite: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  isPinned: z.boolean().optional(),
  importance: z.number().min(1).max(5).optional(),
});

const ListThoughtsSchema = z.object({
  category: z.enum(["WORK", "IDEAS", "EMOTIONS", "DAILY", "LEARNING", "RELATIONSHIPS", "HEALTH", "FINANCE", "DREAMS"]).optional(),
  search: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  cursor: z.string().optional(),
});

// ── Auth ────────────────────────────────────────────────────

import { getCurrentUserId } from "@/lib/auth";

async function ensureDemoUser() {
  const id = "demo-user";
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    await prisma.user.create({
      data: {
        id,
        email: "demo@dreambrain.app",
        name: "Demo User",
      },
    });
  }
}

// ── Cache Invalidation ──────────────────────────────────────

async function invalidateInsightCache(userId: string) {
  try {
    await prisma.insightReport.deleteMany({ where: { userId } });
  } catch {
    // Best-effort — don't propagate cache errors
  }
}

// ── Demo mode helpers ───────────────────────────────────────

const CATEGORIES = ["IDEAS", "WORK", "EMOTIONS", "DAILY", "LEARNING", "RELATIONSHIPS", "HEALTH", "FINANCE", "DREAMS"] as const;

function pickDemoCategory(body: string): string {
  const lower = body.toLowerCase();
  if (lower.match(/idea|concept|what if|build|create|app/)) return "IDEAS";
  if (lower.match(/work|meeting|team|project|deadline/)) return "WORK";
  if (lower.match(/feel|emotion|anxious|happy|sad|grateful/)) return "EMOTIONS";
  if (lower.match(/learn|study|read|course|tutorial/)) return "LEARNING";
  if (lower.match(/health|exercise|run|sleep|meditat/)) return "HEALTH";
  if (lower.match(/dream|vision|aspir|imagine|future/)) return "DREAMS";
  if (lower.match(/money|budget|invest|save|expense/)) return "FINANCE";
  if (lower.match(/friend|family|relation|meet|call/)) return "RELATIONSHIPS";
  return CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
}

function demoCreateThought(parsed: { title?: string; body: string }) {
  const category = pickDemoCategory(parsed.body);
  const id = `demo-${Date.now()}`;
  const words = parsed.body.split(/\s+/).slice(0, 6);
  const title = parsed.title || words.join(" ") + "...";
  const summary = parsed.body.length > 100 ? parsed.body.slice(0, 100) + "..." : parsed.body;

  const thought = {
    id,
    userId: "demo-user",
    title,
    body: parsed.body,
    summary,
    category,
    tags: [category.toLowerCase()],
    keywords: words.slice(0, 3),
    importance: 3,
    inputMethod: "TEXT" as const,
    isFavorite: false,
    isArchived: false,
    isPinned: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    embedding: [],
    emotion: "calm",
    valence: 0.5,
    emotionConfidence: 0.7,
    actionItems: [],
    peopleMentioned: [],
    placesMentioned: [],
  };

  // Add to in-memory mock list so it shows on the feed
  mockThoughts.unshift({
    ...thought,
    createdAt: thought.createdAt.toISOString(),
    emotionSecondary: undefined,
  } as (typeof mockThoughts)[number]);

  return thought;
}

// ── Actions ─────────────────────────────────────────────────

export async function createThought(input: { title?: string; body: string }) {
  const parsed = CreateThoughtSchema.parse(input);

  if (!isDbAvailable()) {
    const thought = demoCreateThought(parsed);
    revalidatePath("/");
    revalidatePath("/brain");
    return thought;
  }

  const userId = await getCurrentUserId();
  if (userId === "demo-user") await ensureDemoUser();

  // AI analysis + embedding
  const analysis = await analyzeThought(parsed.body, parsed.title);
  const embedding = await generateEmbedding(`${analysis.title}. ${parsed.body}`);

  const thought = await prisma.thought.create({
    data: {
      userId,
      title: analysis.title,
      body: parsed.body,
      summary: analysis.summary,
      category: analysis.category as ThoughtCategory,
      tags: analysis.tags,
      keywords: analysis.keywords,
      importance: analysis.importance,
      inputMethod: "TEXT",
      embedding,
      emotion: analysis.emotion,
      emotionSecondary: analysis.emotionSecondary || null,
      valence: analysis.valence,
      emotionConfidence: analysis.confidence,
      actionItems: JSON.parse(JSON.stringify(analysis.actionItems)),
      peopleMentioned: analysis.peopleMentioned,
      placesMentioned: analysis.placesMentioned,
    },
  });

  // Find and create connections to related thoughts
  await findAndCreateConnections(userId, thought.id, thought.tags, thought.keywords, thought.category, embedding);

  await invalidateInsightCache(userId);

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/brain");
  revalidatePath("/insights");

  return thought;
}

export async function getThoughts(input?: {
  category?: string;
  search?: string;
  limit?: number;
  cursor?: string;
}) {
  const parsed = ListThoughtsSchema.parse(input || {});

  const userId = await getCurrentUserId();
  if (userId === "demo-user") await ensureDemoUser();

  const where: Record<string, unknown> = {
    userId,
    isArchived: false,
  };

  if (parsed.category) {
    where.category = parsed.category;
  }

  if (parsed.search) {
    where.OR = [
      { title: { contains: parsed.search, mode: "insensitive" } },
      { body: { contains: parsed.search, mode: "insensitive" } },
      { summary: { contains: parsed.search, mode: "insensitive" } },
      { tags: { hasSome: [parsed.search.toLowerCase()] } },
    ];
  }

  const thoughts = await prisma.thought.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: parsed.limit,
    ...(parsed.cursor ? { skip: 1, cursor: { id: parsed.cursor } } : {}),
  });

  return thoughts;
}

export async function getThoughtById(id: string) {
  const thought = await prisma.thought.findUnique({
    where: { id },
  });

  return thought;
}

export async function getRelatedThoughts(thoughtId: string) {
  const connections = await prisma.thoughtConnection.findMany({
    where: { sourceThoughtId: thoughtId },
    include: { targetThought: true },
    orderBy: { score: "desc" },
    take: 5,
  });

  return connections.map((c) => ({
    thought: c.targetThought,
    score: c.score,
    reason: c.reason || "",
  }));
}

export async function updateThought(input: {
  id: string;
  title?: string;
  body?: string;
  category?: string;
  tags?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  isPinned?: boolean;
  importance?: number;
}) {
  const parsed = UpdateThoughtSchema.parse(input);
  const { id, ...data } = parsed;

  if (!isDbAvailable()) {
    // Demo mode: update in-memory mock
    const mock = mockThoughts.find((t) => t.id === id);
    if (mock) {
      if (data.title) mock.title = data.title;
      if (data.body) mock.body = data.body;
    }
    revalidatePath(`/thoughts/${id}`);
    return { id, ...data };
  }

  // Ownership check
  const userId = await getCurrentUserId();
  const existing = await prisma.thought.findUnique({ where: { id } });
  if (!existing || existing.userId !== userId) {
    throw new Error("Thought not found or access denied");
  }

  // Regenerate embedding and re-analyze if body changed
  const updateData = data as Record<string, unknown>;
  if (data.body !== undefined && data.body.length > 0) {
    const title = data.title || existing.title;
    updateData.embedding = await generateEmbedding(`${title}. ${data.body}`);

    // Re-analyze the thought with updated body
    const analysis = await analyzeThought(data.body, title);
    updateData.summary = analysis.summary;
    updateData.category = analysis.category as ThoughtCategory;
    updateData.tags = analysis.tags;
    updateData.keywords = analysis.keywords;
    updateData.importance = analysis.importance;
    updateData.emotion = analysis.emotion;
    updateData.emotionSecondary = analysis.emotionSecondary || null;
    updateData.valence = analysis.valence;
    updateData.emotionConfidence = analysis.confidence;
    updateData.actionItems = JSON.parse(JSON.stringify(analysis.actionItems));
    updateData.peopleMentioned = analysis.peopleMentioned;
    updateData.placesMentioned = analysis.placesMentioned;
  }

  const thought = await prisma.thought.update({
    where: { id },
    data: updateData,
  });

  // Recalculate connections if body changed
  if (data.body) {
    await prisma.thoughtConnection.deleteMany({ where: { sourceThoughtId: id } });
    await findAndCreateConnections(userId, id, thought.tags, thought.keywords, thought.category, thought.embedding);
  }

  await invalidateInsightCache(userId);

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath(`/thoughts/${id}`);
  revalidatePath("/insights");

  return thought;
}

export async function deleteThought(id: string) {
  if (!isDbAvailable()) {
    const idx = mockThoughts.findIndex((t) => t.id === id);
    if (idx !== -1) mockThoughts.splice(idx, 1);
    revalidatePath("/");
    revalidatePath("/brain");
    return;
  }

  // Ownership check
  const userId = await getCurrentUserId();
  const existing = await prisma.thought.findUnique({ where: { id } });
  if (!existing || existing.userId !== userId) {
    throw new Error("Thought not found or access denied");
  }

  // Clean up all connections referencing this thought
  await prisma.thoughtConnection.deleteMany({
    where: {
      OR: [{ sourceThoughtId: id }, { targetThoughtId: id }],
    },
  });

  await prisma.thought.delete({ where: { id } });

  await invalidateInsightCache(userId);

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/brain");
  revalidatePath("/insights");
}

export async function createVoiceThought(input: {
  body: string;
  voiceDurationSeconds: number;
}) {
  const parsed = z
    .object({
      body: z.string().min(1).max(10000),
      voiceDurationSeconds: z.number().min(0).max(300),
    })
    .parse(input);

  if (!isDbAvailable()) {
    const thought = demoCreateThought({ body: parsed.body });
    revalidatePath("/");
    revalidatePath("/brain");
    return thought;
  }

  const userId = await getCurrentUserId();
  if (userId === "demo-user") await ensureDemoUser();

  const analysis = await analyzeThought(parsed.body);
  const embedding = await generateEmbedding(`${analysis.title}. ${parsed.body}`);

  const thought = await prisma.thought.create({
    data: {
      userId,
      title: analysis.title,
      body: parsed.body,
      summary: analysis.summary,
      category: analysis.category as ThoughtCategory,
      tags: analysis.tags,
      keywords: analysis.keywords,
      importance: analysis.importance,
      inputMethod: "VOICE",
      voiceDurationSeconds: parsed.voiceDurationSeconds,
      embedding,
      emotion: analysis.emotion,
      emotionSecondary: analysis.emotionSecondary || null,
      valence: analysis.valence,
      emotionConfidence: analysis.confidence,
      actionItems: JSON.parse(JSON.stringify(analysis.actionItems)),
      peopleMentioned: analysis.peopleMentioned,
      placesMentioned: analysis.placesMentioned,
    },
  });

  await findAndCreateConnections(userId, thought.id, thought.tags, thought.keywords, thought.category, embedding);

  await invalidateInsightCache(userId);

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/brain");
  revalidatePath("/insights");

  return thought;
}

export async function toggleFavorite(id: string) {
  if (!isDbAvailable()) {
    const mock = mockThoughts.find((t) => t.id === id);
    if (mock) mock.isFavorite = !mock.isFavorite;
    revalidatePath(`/thoughts/${id}`);
    return mock;
  }

  const userId = await getCurrentUserId();
  const thought = await prisma.thought.findUnique({ where: { id } });
  if (!thought || thought.userId !== userId) {
    throw new Error("Thought not found or access denied");
  }

  const updated = await prisma.thought.update({
    where: { id },
    data: { isFavorite: !thought.isFavorite },
  });

  revalidatePath(`/thoughts/${id}`);
  return updated;
}

export async function togglePin(id: string) {
  if (!isDbAvailable()) {
    const mock = mockThoughts.find((t) => t.id === id);
    if (mock) mock.isPinned = !mock.isPinned;
    revalidatePath(`/thoughts/${id}`);
    revalidatePath("/");
    return mock;
  }

  const thought = await prisma.thought.findUnique({ where: { id } });
  if (!thought) throw new Error("Thought not found");

  const updated = await prisma.thought.update({
    where: { id },
    data: { isPinned: !thought.isPinned },
  });

  revalidatePath(`/thoughts/${id}`);
  revalidatePath("/");
  revalidatePath("/timeline");
  return updated;
}

export async function toggleArchive(id: string) {
  if (!isDbAvailable()) {
    const mock = mockThoughts.find((t) => t.id === id);
    if (mock) mock.isArchived = !mock.isArchived;
    revalidatePath(`/thoughts/${id}`);
    revalidatePath("/");
    return mock;
  }

  const thought = await prisma.thought.findUnique({ where: { id } });
  if (!thought) throw new Error("Thought not found");

  const updated = await prisma.thought.update({
    where: { id },
    data: { isArchived: !thought.isArchived },
  });

  revalidatePath(`/thoughts/${id}`);
  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/brain");
  return updated;
}

export async function toggleActionItem(thoughtId: string, itemIndex: number) {
  if (!isDbAvailable()) {
    const mock = mockThoughts.find((t) => t.id === thoughtId);
    if (mock && mock.actionItems[itemIndex]) {
      mock.actionItems[itemIndex].completed = !mock.actionItems[itemIndex].completed;
    }
    revalidatePath(`/thoughts/${thoughtId}`);
    return;
  }

  const userId = await getCurrentUserId();
  const thought = await prisma.thought.findUnique({ where: { id: thoughtId } });

  if (!thought || thought.userId !== userId) {
    throw new Error("Thought not found or access denied");
  }

  const items: ActionItem[] = Array.isArray(thought.actionItems)
    ? (thought.actionItems as unknown as ActionItem[])
    : [];

  if (itemIndex < 0 || itemIndex >= items.length) {
    throw new Error("Invalid action item index");
  }

  items[itemIndex].completed = !items[itemIndex].completed;

  await prisma.thought.update({
    where: { id: thoughtId },
    data: { actionItems: JSON.parse(JSON.stringify(items)) },
  });

  revalidatePath(`/thoughts/${thoughtId}`);
  revalidatePath("/insights");
}

export async function getGraphData() {
  const userId = await getCurrentUserId();
  if (userId === "demo-user") await ensureDemoUser();

  const thoughts = await prisma.thought.findMany({
    where: { userId, isArchived: false },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const thoughtIds = thoughts.map((t) => t.id);

  const connections = await prisma.thoughtConnection.findMany({
    where: {
      sourceThoughtId: { in: thoughtIds },
      targetThoughtId: { in: thoughtIds },
    },
  });

  return { thoughts, connections };
}

// ── Helpers ─────────────────────────────────────────────────

async function findAndCreateConnections(
  userId: string,
  thoughtId: string,
  tags: string[],
  keywords: string[],
  category: ThoughtCategory,
  embedding: number[] = []
) {
  const existingThoughts = await prisma.thought.findMany({
    where: {
      userId,
      id: { not: thoughtId },
      isArchived: false,
    },
    take: 50,
    orderBy: { createdAt: "desc" },
  });

  const hasEmbedding = embedding.length > 0;

  for (const existing of existingThoughts) {
    const sharedTags = tags.filter((t) => existing.tags.includes(t));
    const sharedKeywords = keywords.filter((k) => existing.keywords.includes(k));
    const sameCategory = existing.category === category;

    const tagScore = tags.length > 0 ? sharedTags.length / tags.length : 0;
    const keywordScore = keywords.length > 0 ? sharedKeywords.length / keywords.length : 0;
    const categoryBonus = sameCategory ? 0.15 : 0;

    let score: number;
    let threshold: number;

    if (hasEmbedding && existing.embedding.length > 0) {
      // Vector mode: 60% vector + 25% tag/keyword + 15% category
      const vectorScore = Math.max(0, cosineSimilarity(embedding, existing.embedding));
      const tagKeywordScore = tagScore * 0.6 + keywordScore * 0.4;
      score = vectorScore * 0.6 + tagKeywordScore * 0.25 + categoryBonus;
      threshold = 0.25;
    } else {
      // Fallback: 50% tag + 35% keyword + 15% category (deterministic)
      score = tagScore * 0.5 + keywordScore * 0.35 + categoryBonus;
      threshold = 0.3;
    }

    if (score >= threshold) {
      const reason = [
        sharedTags.length > 0 ? `Shared tags: ${sharedTags.join(", ")}` : "",
        sharedKeywords.length > 0 ? `Shared topics: ${sharedKeywords.join(", ")}` : "",
        sameCategory ? `Same category: ${category}` : "",
      ]
        .filter(Boolean)
        .join(". ");

      await prisma.thoughtConnection.upsert({
        where: {
          sourceThoughtId_targetThoughtId: {
            sourceThoughtId: thoughtId,
            targetThoughtId: existing.id,
          },
        },
        update: { score: Math.min(score, 1), reason },
        create: {
          sourceThoughtId: thoughtId,
          targetThoughtId: existing.id,
          score: Math.min(score, 1),
          reason,
        },
      });
    }
  }
}
