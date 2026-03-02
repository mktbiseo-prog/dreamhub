"use server";

import { z } from "zod";
import { prisma } from "@dreamhub/database";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";

const createUpdateSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be 200 characters or less"),
  content: z.string().min(1, "Content is required").max(5000, "Content must be 5000 characters or less"),
});

export async function createDreamUpdate(
  dreamStoryId: string,
  input: { title: string; content: string }
) {
  const userId = await requireAuth();

  const result = createUpdateSchema.safeParse(input);
  if (!result.success) {
    throw new Error(result.error.issues.map(i => i.message).join(", "));
  }

  // Verify ownership
  const story = await prisma.dreamStory.findUnique({
    where: { id: dreamStoryId },
    select: { userId: true },
  });

  if (!story || story.userId !== userId) {
    throw new Error("Only the dream creator can post updates");
  }

  await prisma.dreamUpdate.create({
    data: {
      dreamStoryId,
      userId,
      title: result.data.title.trim(),
      content: result.data.content.trim(),
    },
  });

  revalidatePath(`/stories/${dreamStoryId}`);
}

export async function deleteDreamUpdate(updateId: string) {
  const userId = await requireAuth();

  const update = await prisma.dreamUpdate.findUnique({
    where: { id: updateId },
    select: { userId: true, dreamStoryId: true },
  });

  if (!update || update.userId !== userId) {
    throw new Error("Only the author can delete this update");
  }

  await prisma.dreamUpdate.delete({ where: { id: updateId } });

  revalidatePath(`/stories/${update.dreamStoryId}`);
}
