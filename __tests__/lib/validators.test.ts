import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  createPostSchema,
  repostSchema,
} from "@/lib/validators";

describe("registerSchema", () => {
  it("accepts valid registration data", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      username: "testuser",
      displayName: "Test User",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = registerSchema.safeParse({
      email: "not-an-email",
      username: "testuser",
      displayName: "Test User",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short username", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      username: "ab",
      displayName: "Test User",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short password", () => {
    const result = registerSchema.safeParse({
      email: "test@example.com",
      username: "testuser",
      displayName: "Test User",
      password: "short",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts valid login data", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });
});

describe("createPostSchema", () => {
  it("accepts valid post content", () => {
    const result = createPostSchema.safeParse({ content: "Hello world!" });
    expect(result.success).toBe(true);
  });

  it("rejects empty content", () => {
    const result = createPostSchema.safeParse({ content: "" });
    expect(result.success).toBe(false);
  });

  it("rejects content over 280 characters", () => {
    const result = createPostSchema.safeParse({ content: "a".repeat(281) });
    expect(result.success).toBe(false);
  });

  it("accepts content with parentId for replies", () => {
    const result = createPostSchema.safeParse({
      content: "Great point!",
      parentId: "clxxxxxxxxxxxxxxxxx",
    });
    expect(result.success).toBe(true);
  });
});

describe("repostSchema", () => {
  it("accepts valid repost", () => {
    const result = repostSchema.safeParse({
      repostOf: "clxxxxxxxxxxxxxxxxx",
    });
    expect(result.success).toBe(true);
  });

  it("rejects repost without repostOf", () => {
    const result = repostSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
