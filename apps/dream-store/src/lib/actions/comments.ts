"use server";

import { z } from "zod";
import { prisma } from "@dreamhub/database";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";

const createCommentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty").max(5000, "Comment must be 5000 characters or less"),
});

export async function createDreamComment(
  dreamStoryId: string,
  content: string
) {
  const userId = await requireAuth();

  const result = createCommentSchema.safeParse({ content });
  if (!result.success) {
    throw new Error(result.error.issues.map(i => i.message).join(", "));
  }

  await prisma.dreamComment.create({
    data: {
      dreamStoryId,
      userId,
      content: result.data.content.trim(),
    },
  });

  revalidatePath(`/stories/${dreamStoryId}`);
}

export async function deleteDreamComment(commentId: string) {
  const userId = await requireAuth();

  const comment = await prisma.dreamComment.findUnique({
    where: { id: commentId },
    select: { userId: true, dreamStoryId: true },
  });

  if (!comment || comment.userId !== userId) {
    throw new Error("Only the author can delete this comment");
  }

  await prisma.dreamComment.delete({ where: { id: commentId } });

  revalidatePath(`/stories/${comment.dreamStoryId}`);
}
