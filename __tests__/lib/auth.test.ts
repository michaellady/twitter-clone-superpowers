import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, createToken, verifyToken } from "@/lib/auth";

describe("hashPassword / verifyPassword", () => {
  it("hashes a password and verifies it correctly", async () => {
    const hash = await hashPassword("mypassword123");
    expect(hash).not.toBe("mypassword123");
    expect(await verifyPassword("mypassword123", hash)).toBe(true);
  });

  it("rejects wrong password", async () => {
    const hash = await hashPassword("mypassword123");
    expect(await verifyPassword("wrongpassword", hash)).toBe(false);
  });
});

describe("createToken / verifyToken", () => {
  it("creates and verifies a JWT token", async () => {
    const token = await createToken({ userId: "user123", username: "testuser" });
    expect(typeof token).toBe("string");

    const payload = await verifyToken(token);
    expect(payload.userId).toBe("user123");
    expect(payload.username).toBe("testuser");
  });

  it("rejects invalid token", async () => {
    const payload = await verifyToken("invalid-token");
    expect(payload).toBeNull();
  });
});
