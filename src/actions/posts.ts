"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createPostSchema, repostSchema } from "@/lib/validators";

export async function createPost(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Not authenticated" };

  const raw = {
    content: formData.get("content") as string,
    parentId: (formData.get("parentId") as string) || undefined,
  };

  const parsed = createPostSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  await db.post.create({
    data: {
      content: parsed.data.content,
      authorId: user.id,
      parentId: parsed.data.parentId,
    },
  });

  if (parsed.data.parentId) {
    revalidatePath(`/post/${parsed.data.parentId}`);
  }
  revalidatePath("/home");
  return { success: true };
}

export async function toggleLike(postId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Not authenticated" };

  const existing = await db.like.findUnique({
    where: { userId_postId: { userId: user.id, postId } },
  });

  if (existing) {
    await db.like.delete({ where: { id: existing.id } });
  } else {
    await db.like.create({ data: { userId: user.id, postId } });
  }

  revalidatePath("/home");
  return { success: true };
}

export async function repost(postId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Not authenticated" };

  const parsed = repostSchema.safeParse({ repostOf: postId });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Check if already reposted
  const existing = await db.post.findFirst({
    where: { authorId: user.id, repostOf: postId },
  });

  if (existing) {
    // Undo repost
    await db.post.delete({ where: { id: existing.id } });
  } else {
    await db.post.create({
      data: { content: null, authorId: user.id, repostOf: postId },
    });
  }

  revalidatePath("/home");
  return { success: true };
}

export async function toggleFollow(targetUserId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Not authenticated" };

  if (user.id === targetUserId) {
    return { error: "Cannot follow yourself" };
  }

  const existing = await db.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: user.id,
        followingId: targetUserId,
      },
    },
  });

  if (existing) {
    await db.follow.delete({ where: { id: existing.id } });
  } else {
    await db.follow.create({
      data: { followerId: user.id, followingId: targetUserId },
    });
  }

  revalidatePath("/home");
  return { success: true };
}
