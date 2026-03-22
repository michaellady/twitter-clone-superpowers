import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

describe("post operations", () => {
  let userId: string;

  beforeEach(async () => {
    await db.like.deleteMany();
    await db.follow.deleteMany();
    await db.post.deleteMany();
    await db.user.deleteMany();

    const user = await db.user.create({
      data: {
        email: "poster@example.com",
        username: "poster",
        displayName: "Poster",
        passwordHash: await hashPassword("password123"),
      },
    });
    userId = user.id;
  });

  it("creates a post", async () => {
    const post = await db.post.create({
      data: { content: "Hello world!", authorId: userId },
    });
    expect(post.content).toBe("Hello world!");
    expect(post.authorId).toBe(userId);
  });

  it("creates a reply (post with parentId)", async () => {
    const parent = await db.post.create({
      data: { content: "Original post", authorId: userId },
    });
    const reply = await db.post.create({
      data: { content: "A reply!", authorId: userId, parentId: parent.id },
    });
    expect(reply.parentId).toBe(parent.id);
  });

  it("creates a repost (post with repostOf, null content)", async () => {
    const original = await db.post.create({
      data: { content: "Original post", authorId: userId },
    });
    const repost = await db.post.create({
      data: { content: null, authorId: userId, repostOf: original.id },
    });
    expect(repost.repostOf).toBe(original.id);
    expect(repost.content).toBeNull();
  });

  it("toggles a like", async () => {
    const post = await db.post.create({
      data: { content: "Likeable post", authorId: userId },
    });

    // Like
    const like = await db.like.create({
      data: { userId, postId: post.id },
    });
    expect(like.userId).toBe(userId);

    // Unlike
    await db.like.delete({ where: { id: like.id } });
    const remaining = await db.like.findMany({ where: { postId: post.id } });
    expect(remaining.length).toBe(0);
  });

  it("enforces one like per user per post", async () => {
    const post = await db.post.create({
      data: { content: "Test post", authorId: userId },
    });

    await db.like.create({ data: { userId, postId: post.id } });

    await expect(
      db.like.create({ data: { userId, postId: post.id } })
    ).rejects.toThrow();
  });
});
