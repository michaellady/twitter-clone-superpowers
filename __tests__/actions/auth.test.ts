import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

// Direct DB tests for auth logic (server actions need Next.js runtime,
// so we test the core logic directly)
describe("auth logic", () => {
  beforeEach(async () => {
    await db.like.deleteMany();
    await db.follow.deleteMany();
    await db.post.deleteMany();
    await db.user.deleteMany();
  });

  it("creates a user with hashed password", async () => {
    const passwordHash = await hashPassword("password123");
    const user = await db.user.create({
      data: {
        email: "test@example.com",
        username: "testuser",
        displayName: "Test User",
        passwordHash,
      },
    });

    expect(user.id).toBeDefined();
    expect(user.email).toBe("test@example.com");
    expect(user.passwordHash).not.toBe("password123");
  });

  it("enforces unique email", async () => {
    const passwordHash = await hashPassword("password123");
    await db.user.create({
      data: {
        email: "test@example.com",
        username: "testuser1",
        displayName: "Test User 1",
        passwordHash,
      },
    });

    await expect(
      db.user.create({
        data: {
          email: "test@example.com",
          username: "testuser2",
          displayName: "Test User 2",
          passwordHash,
        },
      })
    ).rejects.toThrow();
  });

  it("enforces unique username", async () => {
    const passwordHash = await hashPassword("password123");
    await db.user.create({
      data: {
        email: "test1@example.com",
        username: "testuser",
        displayName: "Test User 1",
        passwordHash,
      },
    });

    await expect(
      db.user.create({
        data: {
          email: "test2@example.com",
          username: "testuser",
          displayName: "Test User 2",
          passwordHash,
        },
      })
    ).rejects.toThrow();
  });
});
