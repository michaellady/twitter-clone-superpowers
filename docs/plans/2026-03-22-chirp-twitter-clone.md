# Chirp (Twitter Clone) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "Chirp", a Twitter clone with posting, timeline, likes, reposts, replies, follows, and profiles using Next.js App Router.

**Architecture:** Next.js 14+ App Router with Server Components for data fetching, Server Actions for mutations, and Client Components only for interactive elements. Prisma ORM with PostgreSQL. Stateless JWT auth via HTTP-only cookies and Next.js middleware.

**Tech Stack:** Next.js, TypeScript, Prisma, PostgreSQL, Tailwind CSS, bcrypt, jose (JWT), Zod

**Spec:** `docs/superpowers/specs/2026-03-22-chirp-twitter-clone-design.md`

---

## File Map

```
chirp/
├── src/
│   ├── app/
│   │   ├── layout.tsx                          # Root layout (html, body, fonts, globals)
│   │   ├── globals.css                         # Tailwind directives + CSS custom properties
│   │   ├── page.tsx                            # Root redirect → /home or /login
│   │   ├── (auth)/
│   │   │   ├── layout.tsx                      # Centered minimal auth layout
│   │   │   ├── login/page.tsx                  # Login form
│   │   │   └── register/page.tsx               # Register form
│   │   └── (main)/
│   │       ├── layout.tsx                      # Three-column layout (sidebar, feed, right panel)
│   │       ├── home/page.tsx                   # Timeline feed
│   │       ├── [username]/page.tsx             # Profile page
│   │       └── post/[id]/page.tsx              # Thread view
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx                      # Reusable button with variants
│   │   │   ├── input.tsx                       # Styled form input
│   │   │   └── avatar.tsx                      # Gradient avatar from username hash
│   │   ├── post/
│   │   │   ├── post-card.tsx                   # Single post display (server component)
│   │   │   ├── post-actions.tsx                # Like/reply/repost buttons (client component)
│   │   │   ├── compose-box.tsx                 # Post composer with char counter (client component)
│   │   │   └── post-feed.tsx                   # List of posts with "load more" (server component)
│   │   ├── layout/
│   │   │   ├── sidebar.tsx                     # Left navigation sidebar
│   │   │   ├── right-panel.tsx                 # Right sidebar (who to follow)
│   │   │   └── mobile-nav.tsx                  # Bottom tab bar for mobile
│   │   └── profile/
│   │       ├── profile-header.tsx              # Profile banner, name, bio, stats
│   │       └── follow-button.tsx               # Follow/unfollow toggle (client component)
│   ├── lib/
│   │   ├── db.ts                               # Prisma client singleton
│   │   ├── auth.ts                             # Password hashing, JWT create/verify, getCurrentUser()
│   │   └── validators.ts                       # Zod schemas (register, login, createPost, repost)
│   └── actions/
│       ├── auth.ts                             # register(), login(), logout() server actions
│       └── posts.ts                            # createPost(), toggleLike(), repost(), deletePost()
├── prisma/
│   ├── schema.prisma                           # Full data model
│   └── seed.ts                                 # Demo users, posts, follows, likes
├── middleware.ts                                # Auth guard for (main) routes
├── .env                                        # DATABASE_URL, JWT_SECRET
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
├── package.json
└── __tests__/
    ├── lib/
    │   ├── auth.test.ts                        # Unit tests for auth helpers
    │   └── validators.test.ts                  # Unit tests for Zod schemas
    └── actions/
        ├── auth.test.ts                        # Integration tests for auth actions
        └── posts.test.ts                       # Integration tests for post actions
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `chirp/package.json`, `chirp/tsconfig.json`, `chirp/next.config.ts`, `chirp/tailwind.config.ts`, `chirp/src/app/globals.css`, `chirp/src/app/layout.tsx`, `chirp/.env`, `chirp/.gitignore`

- [ ] **Step 1: Initialize Next.js project**

```bash
cd /Users/mikelady/dev/superpowers
npx create-next-app@latest chirp --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

Expected: Project created at `chirp/` with all config files.

- [ ] **Step 2: Install dependencies**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm install prisma @prisma/client bcryptjs jose zod
npm install -D @types/bcryptjs vitest @vitejs/plugin-react
```

- [ ] **Step 3: Create `.env` file**

Create `chirp/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/chirp?schema=public"
JWT_SECRET="chirp-dev-secret-change-in-production"
```

- [ ] **Step 4: Update `.gitignore`**

Append to `chirp/.gitignore`:

```
.env
```

- [ ] **Step 5: Create vitest config**

Create `chirp/vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 6: Add test script to package.json**

Add to `scripts` in `chirp/package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 7: Update `globals.css` with design tokens**

Replace contents of `chirp/src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --accent-start: #667eea;
  --accent-end: #764ba2;
}

body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    sans-serif;
  background: #fafafa;
  color: #1a1a1a;
}
```

- [ ] **Step 8: Update root layout**

Replace `chirp/src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chirp",
  description: "A Twitter clone built with Next.js",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fafafa]">{children}</body>
    </html>
  );
}
```

- [ ] **Step 9: Verify dev server starts**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm run dev
```

Visit `http://localhost:3000` — should see the default Next.js page with Tailwind working.

- [ ] **Step 10: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add -A
git commit -m "feat: scaffold Chirp project with Next.js, Tailwind, Prisma, Vitest"
```

---

## Task 2: Prisma Schema & Database Setup

**Files:**
- Create: `chirp/prisma/schema.prisma`, `chirp/src/lib/db.ts`

- [ ] **Step 1: Initialize Prisma**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx prisma init
```

- [ ] **Step 2: Write the schema**

Replace `chirp/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  username     String   @unique
  displayName  String
  bio          String?
  avatarUrl    String?
  passwordHash String
  createdAt    DateTime @default(now())

  posts     Post[]
  likes     Like[]
  following Follow[] @relation("following")
  followers Follow[] @relation("followers")
}

model Post {
  id        String   @id @default(cuid())
  content   String?  @db.VarChar(280)
  createdAt DateTime @default(now())

  authorId String
  author   User   @relation(fields: [authorId], references: [id], onDelete: Cascade)

  parentId String?
  parent   Post?   @relation("replies", fields: [parentId], references: [id], onDelete: SetNull)
  replies  Post[]  @relation("replies")

  repostOf     String?
  originalPost Post?   @relation("reposts", fields: [repostOf], references: [id], onDelete: SetNull)
  reposts      Post[]  @relation("reposts")

  likes Like[]
}

model Like {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  postId String
  post   Post   @relation(fields: [postId], references: [id], onDelete: Cascade)

  @@unique([userId, postId])
}

model Follow {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())

  followerId  String
  follower    User   @relation("following", fields: [followerId], references: [id], onDelete: Cascade)
  followingId String
  following   User   @relation("followers", fields: [followingId], references: [id], onDelete: Cascade)

  @@unique([followerId, followingId])
}
```

- [ ] **Step 3: Create Prisma client singleton**

Create `chirp/src/lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

- [ ] **Step 4: Run migration**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx prisma migrate dev --name init
```

Expected: Migration created and applied. `prisma/migrations/` directory created.

- [ ] **Step 5: Verify Prisma client generates**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx prisma generate
```

Expected: "Generated Prisma Client"

- [ ] **Step 6: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add prisma/ src/lib/db.ts
git commit -m "feat: add Prisma schema with User, Post, Like, Follow models"
```

---

## Task 3: Zod Validators

**Files:**
- Create: `chirp/src/lib/validators.ts`, `chirp/__tests__/lib/validators.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `chirp/__tests__/lib/validators.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/lib/validators.test.ts
```

Expected: FAIL — cannot resolve `@/lib/validators`

- [ ] **Step 3: Implement validators**

Create `chirp/src/lib/validators.ts`:

```typescript
import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(50, "Display name must be at most 50 characters"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createPostSchema = z.object({
  content: z
    .string()
    .min(1, "Post cannot be empty")
    .max(280, "Post cannot exceed 280 characters"),
  parentId: z.string().optional(),
});

export const repostSchema = z.object({
  repostOf: z.string().min(1, "Original post ID is required"),
});
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/lib/validators.test.ts
```

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/lib/validators.ts __tests__/lib/validators.test.ts
git commit -m "feat: add Zod validation schemas for auth and posts"
```

---

## Task 4: Auth Helpers

**Files:**
- Create: `chirp/src/lib/auth.ts`, `chirp/__tests__/lib/auth.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `chirp/__tests__/lib/auth.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/lib/auth.test.ts
```

Expected: FAIL — cannot resolve `@/lib/auth`

- [ ] **Step 3: Implement auth helpers**

Create `chirp/src/lib/auth.ts`:

```typescript
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "./db";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-secret"
);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createToken(payload: {
  userId: string;
  username: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyToken(
  token: string
): Promise<{ userId: string; username: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as { userId: string; username: string };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  return db.user.findUnique({
    where: { id: payload.userId },
  });
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/lib/auth.test.ts
```

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/lib/auth.ts __tests__/lib/auth.test.ts
git commit -m "feat: add auth helpers (password hashing, JWT create/verify)"
```

---

## Task 5: Auth Server Actions

**Files:**
- Create: `chirp/src/actions/auth.ts`, `chirp/__tests__/actions/auth.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `chirp/__tests__/actions/auth.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/actions/auth.test.ts
```

Expected: FAIL (database not set up for tests, or imports fail)

Note: If the test database isn't available, create it first:
```bash
createdb chirp_test
```
And use `DATABASE_URL` pointing to `chirp_test` for test runs if needed. Alternatively, tests can run against the dev database with cleanup.

- [ ] **Step 3: Implement auth server actions**

Create `chirp/src/actions/auth.ts`:

```typescript
"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  hashPassword,
  verifyPassword,
  createToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";
import { registerSchema, loginSchema } from "@/lib/validators";

export async function register(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    username: formData.get("username") as string,
    displayName: formData.get("displayName") as string,
    password: formData.get("password") as string,
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { email, username, displayName, password } = parsed.data;

  const existingEmail = await db.user.findUnique({ where: { email } });
  if (existingEmail) {
    return { error: "Email already in use" };
  }

  const existingUsername = await db.user.findUnique({ where: { username } });
  if (existingUsername) {
    return { error: "Username already taken" };
  }

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({
    data: { email, username, displayName, passwordHash },
  });

  const token = await createToken({ userId: user.id, username: user.username });
  await setSessionCookie(token);
  redirect("/home");
}

export async function login(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.errors[0].message };
  }

  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "Invalid email or password" };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password" };
  }

  const token = await createToken({ userId: user.id, username: user.username });
  await setSessionCookie(token);
  redirect("/home");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/actions/auth.test.ts
```

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/actions/auth.ts __tests__/actions/auth.test.ts
git commit -m "feat: add auth server actions (register, login, logout)"
```

---

## Task 6: Auth Middleware

**Files:**
- Create: `chirp/middleware.ts`

- [ ] **Step 1: Create middleware**

Create `chirp/middleware.ts`:

```typescript
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-secret"
);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Auth pages — redirect to /home if already logged in
  if (pathname === "/login" || pathname === "/register") {
    const token = request.cookies.get("session")?.value;
    if (token) {
      try {
        await jwtVerify(token, secret);
        return NextResponse.redirect(new URL("/home", request.url));
      } catch {
        // Invalid token, let them access auth pages
      }
    }
    return NextResponse.next();
  }

  // Protected pages — redirect to /login if not logged in
  const token = request.cookies.get("session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/home", "/login", "/register", "/((?!api|_next|favicon.ico).*)"],
};
```

- [ ] **Step 2: Verify manually**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm run dev
```

Visit `http://localhost:3000/home` — should redirect to `/login`.

- [ ] **Step 3: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add middleware.ts
git commit -m "feat: add auth middleware for route protection"
```

---

## Task 7: UI Primitives

**Files:**
- Create: `chirp/src/components/ui/button.tsx`, `chirp/src/components/ui/input.tsx`, `chirp/src/components/ui/avatar.tsx`

- [ ] **Step 1: Create Button component**

Create `chirp/src/components/ui/button.tsx`:

```tsx
import { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline";
  size?: "sm" | "md" | "lg";
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const base = "font-semibold rounded-full transition-colors disabled:opacity-50";

  const variants = {
    primary: "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90",
    secondary: "bg-gray-900 text-white hover:bg-gray-800",
    outline: "border border-gray-300 text-gray-900 hover:bg-gray-50",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-5 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
```

- [ ] **Step 2: Create Input component**

Create `chirp/src/components/ui/input.tsx`:

```tsx
import { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#667eea] focus:border-transparent ${
          error ? "border-red-500" : "border-gray-300"
        } ${className}`}
        {...props}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 3: Create Avatar component**

Create `chirp/src/components/ui/avatar.tsx`:

```tsx
type AvatarProps = {
  username: string;
  size?: "sm" | "md" | "lg";
};

const gradients = [
  "from-[#667eea] to-[#764ba2]",
  "from-[#f59e0b] to-[#ef4444]",
  "from-[#10b981] to-[#059669]",
  "from-[#8b5cf6] to-[#6366f1]",
  "from-[#ec4899] to-[#f43f5e]",
  "from-[#06b6d4] to-[#0284c7]",
  "from-[#f97316] to-[#ea580c]",
  "from-[#14b8a6] to-[#0d9488]",
];

function hashUsername(username: string): number {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash << 5) - hash + username.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const sizes = {
  sm: "w-9 h-9 text-sm",
  md: "w-11 h-11 text-base",
  lg: "w-16 h-16 text-xl",
};

export function Avatar({ username, size = "md" }: AvatarProps) {
  const gradient = gradients[hashUsername(username) % gradients.length];
  const initial = username.charAt(0).toUpperCase();

  return (
    <div
      className={`${sizes[size]} bg-gradient-to-br ${gradient} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}
    >
      {initial}
    </div>
  );
}
```

- [ ] **Step 4: Verify components render**

Create a temporary test page or import into an existing page and check visually.

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/components/ui/
git commit -m "feat: add UI primitives (Button, Input, Avatar)"
```

---

## Task 8: Auth Pages (Login & Register)

**Files:**
- Create: `chirp/src/app/(auth)/layout.tsx`, `chirp/src/app/(auth)/login/page.tsx`, `chirp/src/app/(auth)/register/page.tsx`

- [ ] **Step 1: Create auth layout**

Create `chirp/src/app/(auth)/layout.tsx`:

```tsx
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
      <div className="w-full max-w-md px-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
            🐦 Chirp
          </h1>
        </div>
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create register page**

Create `chirp/src/app/(auth)/register/page.tsx`:

```tsx
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { register } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(register, null);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Create your account</h2>
      <form action={formAction} className="space-y-4">
        <Input label="Email" name="email" type="email" required />
        <Input label="Username" name="username" required />
        <Input label="Display Name" name="displayName" required />
        <Input label="Password" name="password" type="password" required />
        {state?.error && (
          <p className="text-sm text-red-500">{state.error}</p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Creating account..." : "Sign up"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-center text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="text-[#667eea] hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
```

- [ ] **Step 3: Create login page**

Create `chirp/src/app/(auth)/login/page.tsx`:

```tsx
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, null);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Log in to Chirp</h2>
      <form action={formAction} className="space-y-4">
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required />
        {state?.error && (
          <p className="text-sm text-red-500">{state.error}</p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Logging in..." : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-center text-gray-500">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-[#667eea] hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
```

- [ ] **Step 4: Create root page redirect**

Replace `chirp/src/app/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/home");
  } else {
    redirect("/login");
  }
}
```

- [ ] **Step 5: Test manually**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm run dev
```

1. Visit `http://localhost:3000` — redirects to `/login`
2. Click "Sign up" — navigate to `/register`
3. Fill out registration form and submit — should redirect to `/home` (will 404 for now, that's expected)

- [ ] **Step 6: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/app/page.tsx src/app/\(auth\)/
git commit -m "feat: add login and registration pages"
```

---

## Task 9: Main Layout (Sidebar, Right Panel, Mobile Nav)

**Files:**
- Create: `chirp/src/app/(main)/layout.tsx`, `chirp/src/components/layout/sidebar.tsx`, `chirp/src/components/layout/right-panel.tsx`, `chirp/src/components/layout/mobile-nav.tsx`

- [ ] **Step 1: Create Sidebar**

Create `chirp/src/components/layout/sidebar.tsx`:

```tsx
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export async function Sidebar() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <aside className="hidden md:flex flex-col w-[220px] h-screen sticky top-0 border-r border-gray-200 bg-white p-5">
      <Link
        href="/home"
        className="text-2xl font-extrabold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent mb-8"
      >
        🐦 Chirp
      </Link>

      <nav className="flex flex-col gap-1">
        <Link
          href="/home"
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] font-semibold text-[#667eea] bg-[#f0f0ff]"
        >
          🏠 Home
        </Link>
        <span className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-400 cursor-not-allowed">
          🔍 Explore
        </span>
        <span className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-400 cursor-not-allowed">
          🔔 Notifications
        </span>
        <Link
          href={`/${user.username}`}
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-600 hover:bg-gray-100"
        >
          👤 Profile
        </Link>
      </nav>

      <Link href="/home" className="mt-6">
        <Button className="w-full" size="lg">
          Post
        </Button>
      </Link>

      <div className="mt-auto flex items-center gap-3">
        <Avatar username={user.username} size="sm" />
        <div>
          <p className="text-sm font-semibold text-gray-900">
            {user.displayName}
          </p>
          <p className="text-xs text-gray-500">@{user.username}</p>
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create Right Panel**

Create `chirp/src/components/layout/right-panel.tsx`:

```tsx
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";

// Note: The Follow button here links to the profile page where the
// full FollowButton client component (Task 13) handles the action.
// After Task 13 is complete, you can optionally import FollowButton
// here for inline follow functionality.

export async function RightPanel() {
  const user = await getCurrentUser();
  if (!user) return null;

  const suggestions = await db.user.findMany({
    where: {
      id: { not: user.id },
      followers: { none: { followerId: user.id } },
    },
    take: 3,
  });

  return (
    <aside className="hidden lg:block w-[280px] h-screen sticky top-0 p-5">
      {suggestions.length > 0 && (
        <div className="bg-gray-50 rounded-2xl p-4">
          <h3 className="font-bold text-lg text-gray-900 mb-4">
            Who to follow
          </h3>
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <Link href={`/${s.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                  <Avatar username={s.username} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {s.displayName}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      @{s.username}
                    </p>
                  </div>
                </Link>
                <Button variant="secondary" size="sm">
                  Follow
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
```

- [ ] **Step 3: Create Mobile Nav**

Create `chirp/src/components/layout/mobile-nav.tsx`:

```tsx
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function MobileNav() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white flex justify-around py-3 z-50">
      <Link href="/home" className="text-xl">
        🏠
      </Link>
      <span className="text-xl opacity-40 cursor-not-allowed">🔍</span>
      <span className="text-xl opacity-40 cursor-not-allowed">🔔</span>
      <Link href={`/${user.username}`} className="text-xl">
        👤
      </Link>
    </nav>
  );
}
```

- [ ] **Step 4: Create main layout**

Create `chirp/src/app/(main)/layout.tsx`:

```tsx
import { Sidebar } from "@/components/layout/sidebar";
import { RightPanel } from "@/components/layout/right-panel";
import { MobileNav } from "@/components/layout/mobile-nav";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-center min-h-screen">
      <Sidebar />
      <main className="flex-1 max-w-[600px] border-r border-gray-200 bg-white min-h-screen">
        {children}
      </main>
      <RightPanel />
      <MobileNav />
    </div>
  );
}
```

- [ ] **Step 5: Test manually**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm run dev
```

Register a user, navigate to `/home` — should see three-column layout with sidebar and right panel. Mobile view should show bottom tab bar.

- [ ] **Step 6: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/app/\(main\)/layout.tsx src/components/layout/
git commit -m "feat: add main layout with sidebar, right panel, mobile nav"
```

---

## Task 10: Post Server Actions

**Files:**
- Create: `chirp/src/actions/posts.ts`, `chirp/__tests__/actions/posts.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `chirp/__tests__/actions/posts.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/actions/posts.test.ts
```

Expected: FAIL or partial failures depending on DB state.

- [ ] **Step 3: Implement post server actions**

Create `chirp/src/actions/posts.ts`:

```typescript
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
    return { error: parsed.error.errors[0].message };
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
    return { error: parsed.error.errors[0].message };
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npx vitest run __tests__/actions/posts.test.ts
```

Expected: All tests PASS

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/actions/posts.ts __tests__/actions/posts.test.ts
git commit -m "feat: add post server actions (create, like, repost, follow)"
```

---

## Task 11: Post Components

**Files:**
- Create: `chirp/src/components/post/post-card.tsx`, `chirp/src/components/post/post-actions.tsx`, `chirp/src/components/post/compose-box.tsx`, `chirp/src/components/post/post-feed.tsx`

- [ ] **Step 1: Create PostActions (client component)**

Create `chirp/src/components/post/post-actions.tsx`:

```tsx
"use client";

import { useOptimistic, useTransition } from "react";
import { toggleLike, repost } from "@/actions/posts";

type PostActionsProps = {
  postId: string;
  likeCount: number;
  replyCount: number;
  repostCount: number;
  isLiked: boolean;
  isReposted: boolean;
};

export function PostActions({
  postId,
  likeCount,
  replyCount,
  repostCount,
  isLiked,
  isReposted,
}: PostActionsProps) {
  const [isPending, startTransition] = useTransition();

  const [optimisticLike, setOptimisticLike] = useOptimistic(
    { count: likeCount, liked: isLiked },
    (state, _: unknown) => ({
      count: state.liked ? state.count - 1 : state.count + 1,
      liked: !state.liked,
    })
  );

  const [optimisticRepost, setOptimisticRepost] = useOptimistic(
    { count: repostCount, reposted: isReposted },
    (state, _: unknown) => ({
      count: state.reposted ? state.count - 1 : state.count + 1,
      reposted: !state.reposted,
    })
  );

  function handleLike() {
    startTransition(async () => {
      setOptimisticLike(null);
      await toggleLike(postId);
    });
  }

  function handleRepost() {
    startTransition(async () => {
      setOptimisticRepost(null);
      await repost(postId);
    });
  }

  return (
    <div className="flex gap-14 text-gray-500 text-[13px]">
      <span className="flex items-center gap-1.5">
        💬 <span>{replyCount}</span>
      </span>
      <button
        onClick={handleRepost}
        disabled={isPending}
        className={`flex items-center gap-1.5 hover:text-green-600 transition-colors ${
          optimisticRepost.reposted ? "text-green-600" : ""
        }`}
      >
        🔄 <span>{optimisticRepost.count}</span>
      </button>
      <button
        onClick={handleLike}
        disabled={isPending}
        className={`flex items-center gap-1.5 hover:text-red-500 transition-colors ${
          optimisticLike.liked ? "text-red-500" : ""
        }`}
      >
        {optimisticLike.liked ? "❤️" : "🤍"}{" "}
        <span>{optimisticLike.count}</span>
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create PostCard (server component)**

Create `chirp/src/components/post/post-card.tsx`:

```tsx
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { PostActions } from "./post-actions";

type PostCardProps = {
  post: {
    id: string;
    content: string | null;
    createdAt: Date;
    author: { username: string; displayName: string };
    repostOf: string | null;
    originalPost?: {
      id: string;
      content: string | null;
      createdAt: Date;
      author: { username: string; displayName: string };
    } | null;
    _count: { replies: number; likes: number; reposts: number };
    isLiked: boolean;
    isReposted: boolean;
  };
  repostedBy?: string;
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export function PostCard({ post, repostedBy }: PostCardProps) {
  // If this is a plain repost, show the original post with a "reposted by" label
  // Use the original post's ID for actions and its own counts
  if (post.repostOf && post.originalPost && !post.content) {
    return (
      <PostCard
        post={{
          ...post.originalPost,
          _count: post.originalPost._count ?? post._count,
          isLiked: post.isLiked,
          isReposted: post.isReposted,
          repostOf: null,
        }}
        repostedBy={post.author.displayName}
      />
    );
  }

  return (
    <article className="px-5 py-4 border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
      {repostedBy && (
        <p className="text-xs text-gray-500 mb-2 ml-14">
          🔄 {repostedBy} reposted
        </p>
      )}
      <div className="flex gap-3">
        <Link href={`/${post.author.username}`}>
          <Avatar username={post.author.username} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5 mb-1">
            <Link
              href={`/${post.author.username}`}
              className="font-semibold text-gray-900 hover:underline text-[15px]"
            >
              {post.author.displayName}
            </Link>
            <span className="text-gray-500 text-sm">
              @{post.author.username} · {timeAgo(post.createdAt)}
            </span>
          </div>
          <Link href={`/post/${post.id}`}>
            <p className="text-gray-900 text-[15px] leading-relaxed mb-2.5">
              {post.content}
            </p>
          </Link>
          <PostActions
            postId={post.id}
            likeCount={post._count.likes}
            replyCount={post._count.replies}
            repostCount={post._count.reposts}
            isLiked={post.isLiked}
            isReposted={post.isReposted}
          />
        </div>
      </div>
    </article>
  );
}
```

- [ ] **Step 3: Create ComposeBox (client component)**

Create `chirp/src/components/post/compose-box.tsx`:

```tsx
"use client";

import { useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { createPost } from "@/actions/posts";

type ComposeBoxProps = {
  username: string;
  parentId?: string;
  placeholder?: string;
};

export function ComposeBox({
  username,
  parentId,
  placeholder = "What's happening?",
}: ComposeBoxProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const remaining = 280 - content.length;
  const isOverLimit = remaining < 0;
  const isEmpty = content.trim().length === 0;

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createPost(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        setContent("");
        setError("");
      }
    });
  }

  return (
    <div className="px-5 py-4 border-b border-gray-100">
      <form ref={formRef} action={handleSubmit} className="flex gap-3">
        <Avatar username={username} />
        <div className="flex-1">
          <textarea
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            rows={2}
            className="w-full resize-none text-lg placeholder-gray-400 focus:outline-none bg-transparent"
          />
          {parentId && <input type="hidden" name="parentId" value={parentId} />}
          {error && <p className="text-sm text-red-500 mb-2">{error}</p>}
          <div className="flex items-center justify-end gap-3">
            <span
              className={`text-sm ${
                isOverLimit
                  ? "text-red-500"
                  : remaining <= 20
                  ? "text-yellow-500"
                  : "text-gray-400"
              }`}
            >
              {remaining}
            </span>
            <Button
              type="submit"
              disabled={isPending || isEmpty || isOverLimit}
              size="sm"
            >
              {isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Create PostFeed (server component)**

Create `chirp/src/components/post/post-feed.tsx`:

```tsx
import { PostCard } from "./post-card";

type Post = {
  id: string;
  content: string | null;
  createdAt: Date;
  author: { username: string; displayName: string };
  repostOf: string | null;
  originalPost?: {
    id: string;
    content: string | null;
    createdAt: Date;
    author: { username: string; displayName: string };
  } | null;
  _count: { replies: number; likes: number; reposts: number };
  isLiked: boolean;
  isReposted: boolean;
};

type PostFeedProps = {
  posts: Post[];
  emptyMessage?: string;
  loadMoreHref?: string;
};

export function PostFeed({
  posts,
  emptyMessage = "No posts yet.",
  loadMoreHref,
}: PostFeedProps) {
  if (posts.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {loadMoreHref && (
        <div className="py-4 text-center">
          <a
            href={loadMoreHref}
            className="text-[#667eea] text-sm font-semibold hover:underline"
          >
            Load more
          </a>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/components/post/
git commit -m "feat: add post components (PostCard, PostActions, ComposeBox, PostFeed)"
```

---

## Task 12: Home Timeline Page

**Files:**
- Create: `chirp/src/app/(main)/home/page.tsx`

- [ ] **Step 1: Create home page**

Create `chirp/src/app/(main)/home/page.tsx`:

```tsx
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ComposeBox } from "@/components/post/compose-box";
import { PostFeed } from "@/components/post/post-feed";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const cursor = params.cursor;

  const following = await db.follow.findMany({
    where: { followerId: user.id },
    select: { followingId: true },
  });

  const followingIds = [...following.map((f) => f.followingId), user.id];

  const posts = await db.post.findMany({
    where: { authorId: { in: followingIds }, parentId: null },
    orderBy: { createdAt: "desc" },
    take: 20,
    ...(cursor && {
      cursor: { id: cursor },
      skip: 1,
    }),
    include: {
      author: { select: { username: true, displayName: true } },
      originalPost: {
        include: {
          author: { select: { username: true, displayName: true } },
          _count: { select: { replies: true, likes: true, reposts: true } },
        },
      },
      _count: { select: { replies: true, likes: true, reposts: true } },
    },
  });

  const postsWithUserState = await Promise.all(
    posts.map(async (post) => {
      const [isLiked, isReposted] = await Promise.all([
        db.like
          .findUnique({
            where: { userId_postId: { userId: user.id, postId: post.id } },
          })
          .then((l) => !!l),
        db.post
          .findFirst({
            where: { authorId: user.id, repostOf: post.id },
          })
          .then((r) => !!r),
      ]);
      return { ...post, isLiked, isReposted };
    })
  );

  return (
    <>
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-5 py-4">
        <h1 className="text-lg font-bold text-gray-900">Home</h1>
      </header>
      <ComposeBox username={user.username} />
      <PostFeed
        posts={postsWithUserState}
        emptyMessage="No posts yet. Follow some people or post something!"
        loadMoreHref={
          postsWithUserState.length >= 20
            ? `/home?cursor=${postsWithUserState[postsWithUserState.length - 1].id}`
            : undefined
        }
      />
    </>
  );
}
```

- [ ] **Step 2: Test manually**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm run dev
```

Log in, visit `/home` — should see compose box and empty feed message.

- [ ] **Step 3: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/app/\(main\)/home/
git commit -m "feat: add home timeline page with compose box and feed"
```

---

## Task 13: Profile Page

**Files:**
- Create: `chirp/src/app/(main)/[username]/page.tsx`, `chirp/src/components/profile/profile-header.tsx`, `chirp/src/components/profile/follow-button.tsx`

- [ ] **Step 1: Create FollowButton (client component)**

Create `chirp/src/components/profile/follow-button.tsx`:

```tsx
"use client";

import { useOptimistic, useTransition } from "react";
import { toggleFollow } from "@/actions/posts";
import { Button } from "@/components/ui/button";

type FollowButtonProps = {
  targetUserId: string;
  isFollowing: boolean;
};

export function FollowButton({ targetUserId, isFollowing }: FollowButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [optimisticFollowing, setOptimisticFollowing] = useOptimistic(
    isFollowing,
    (state, _: unknown) => !state
  );

  function handleClick() {
    startTransition(async () => {
      setOptimisticFollowing(null);
      await toggleFollow(targetUserId);
    });
  }

  return (
    <Button
      onClick={handleClick}
      disabled={isPending}
      variant={optimisticFollowing ? "outline" : "secondary"}
      size="sm"
    >
      {optimisticFollowing ? "Following" : "Follow"}
    </Button>
  );
}
```

- [ ] **Step 2: Create ProfileHeader**

Create `chirp/src/components/profile/profile-header.tsx`:

```tsx
import { Avatar } from "@/components/ui/avatar";
import { FollowButton } from "./follow-button";

type ProfileHeaderProps = {
  user: {
    id: string;
    username: string;
    displayName: string;
    bio: string | null;
    createdAt: Date;
  };
  followerCount: number;
  followingCount: number;
  isOwnProfile: boolean;
  isFollowing: boolean;
};

export function ProfileHeader({
  user,
  followerCount,
  followingCount,
  isOwnProfile,
  isFollowing,
}: ProfileHeaderProps) {
  return (
    <div>
      <div className="h-32 bg-gradient-to-r from-[#667eea] to-[#764ba2]" />
      <div className="px-5 relative">
        <div className="-mt-10 flex justify-between items-start">
          <Avatar username={user.username} size="lg" />
          {!isOwnProfile && (
            <div className="mt-12">
              <FollowButton
                targetUserId={user.id}
                isFollowing={isFollowing}
              />
            </div>
          )}
        </div>
        <div className="mt-3">
          <h2 className="text-xl font-bold text-gray-900">
            {user.displayName}
          </h2>
          <p className="text-gray-500 text-sm">@{user.username}</p>
          {user.bio && (
            <p className="text-gray-900 text-sm mt-2 leading-relaxed">
              {user.bio}
            </p>
          )}
          <div className="flex gap-4 mt-3 text-sm text-gray-500">
            <span>
              <strong className="text-gray-900">{followingCount}</strong>{" "}
              Following
            </span>
            <span>
              <strong className="text-gray-900">{followerCount}</strong>{" "}
              Followers
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create profile page**

Create `chirp/src/app/(main)/[username]/page.tsx`:

```tsx
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ProfileHeader } from "@/components/profile/profile-header";
import { PostFeed } from "@/components/post/post-feed";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { username } = await params;

  const profileUser = await db.user.findUnique({
    where: { username },
    include: {
      _count: { select: { followers: true, following: true } },
    },
  });

  if (!profileUser) notFound();

  const isOwnProfile = currentUser.id === profileUser.id;

  const isFollowing = isOwnProfile
    ? false
    : !!(await db.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUser.id,
            followingId: profileUser.id,
          },
        },
      }));

  const posts = await db.post.findMany({
    where: { authorId: profileUser.id, parentId: null },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      author: { select: { username: true, displayName: true } },
      originalPost: {
        include: {
          author: { select: { username: true, displayName: true } },
          _count: { select: { replies: true, likes: true, reposts: true } },
        },
      },
      _count: { select: { replies: true, likes: true, reposts: true } },
    },
  });

  const postsWithUserState = await Promise.all(
    posts.map(async (post) => {
      const [isLiked, isReposted] = await Promise.all([
        db.like
          .findUnique({
            where: {
              userId_postId: { userId: currentUser.id, postId: post.id },
            },
          })
          .then((l) => !!l),
        db.post
          .findFirst({
            where: { authorId: currentUser.id, repostOf: post.id },
          })
          .then((r) => !!r),
      ]);
      return { ...post, isLiked, isReposted };
    })
  );

  return (
    <>
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-5 py-4">
        <h1 className="text-lg font-bold text-gray-900">
          {profileUser.displayName}
        </h1>
      </header>
      <ProfileHeader
        user={profileUser}
        followerCount={profileUser._count.followers}
        followingCount={profileUser._count.following}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
      />
      <div className="border-b border-gray-100 mt-4">
        <div className="flex">
          <div className="flex-1 text-center py-3 font-semibold text-[#667eea] border-b-2 border-[#667eea] text-sm">
            Posts
          </div>
          <div className="flex-1 text-center py-3 text-gray-500 text-sm">
            Replies
          </div>
          <div className="flex-1 text-center py-3 text-gray-500 text-sm">
            Likes
          </div>
        </div>
      </div>
      <PostFeed
        posts={postsWithUserState}
        emptyMessage="No posts yet."
      />
    </>
  );
}
```

- [ ] **Step 4: Test manually**

Visit `http://localhost:3000/<your-username>` — should see profile header with banner, avatar, stats, and posts tab.

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/app/\(main\)/\\[username\\]/ src/components/profile/
git commit -m "feat: add profile page with header, follow button, and posts"
```

---

## Task 14: Thread View Page

**Files:**
- Create: `chirp/src/app/(main)/post/[id]/page.tsx`

- [ ] **Step 1: Create thread view page**

Create `chirp/src/app/(main)/post/[id]/page.tsx`:

```tsx
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PostCard } from "@/components/post/post-card";
import { ComposeBox } from "@/components/post/compose-box";
import { PostFeed } from "@/components/post/post-feed";
import Link from "next/link";

async function getPostWithState(postId: string, currentUserId: string) {
  const post = await db.post.findUnique({
    where: { id: postId },
    include: {
      author: { select: { username: true, displayName: true } },
      originalPost: {
        include: {
          author: { select: { username: true, displayName: true } },
          _count: { select: { replies: true, likes: true, reposts: true } },
        },
      },
      _count: { select: { replies: true, likes: true, reposts: true } },
    },
  });

  if (!post) return null;

  const [isLiked, isReposted] = await Promise.all([
    db.like
      .findUnique({
        where: {
          userId_postId: { userId: currentUserId, postId: post.id },
        },
      })
      .then((l) => !!l),
    db.post
      .findFirst({
        where: { authorId: currentUserId, repostOf: post.id },
      })
      .then((r) => !!r),
  ]);

  return { ...post, isLiked, isReposted };
}

async function getParentChain(postId: string | null, currentUserId: string, depth = 0) {
  if (!postId || depth >= 3) return [];

  const post = await getPostWithState(postId, currentUserId);
  if (!post) return [];

  const parents = await getParentChain(post.parentId, currentUserId, depth + 1);
  return [...parents, post];
}

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const { id } = await params;

  const post = await getPostWithState(id, currentUser.id);
  if (!post) notFound();

  const parentChain = await getParentChain(post.parentId, currentUser.id);

  const replies = await db.post.findMany({
    where: { parentId: id },
    orderBy: { createdAt: "asc" },
    include: {
      author: { select: { username: true, displayName: true } },
      originalPost: {
        include: {
          author: { select: { username: true, displayName: true } },
          _count: { select: { replies: true, likes: true, reposts: true } },
        },
      },
      _count: { select: { replies: true, likes: true, reposts: true } },
    },
  });

  const repliesWithState = await Promise.all(
    replies.map(async (reply) => {
      const [isLiked, isReposted] = await Promise.all([
        db.like
          .findUnique({
            where: {
              userId_postId: { userId: currentUser.id, postId: reply.id },
            },
          })
          .then((l) => !!l),
        db.post
          .findFirst({
            where: { authorId: currentUser.id, repostOf: reply.id },
          })
          .then((r) => !!r),
      ]);
      return { ...reply, isLiked, isReposted };
    })
  );

  return (
    <>
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-5 py-4">
        <div className="flex items-center gap-4">
          <Link href="/home" className="text-gray-500 hover:text-gray-900">
            ← Back
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Post</h1>
        </div>
      </header>

      {/* Parent chain */}
      {parentChain.map((parent) => (
        <PostCard key={parent.id} post={parent} />
      ))}

      {/* Main post */}
      <PostCard post={post} />

      {/* Reply box */}
      <ComposeBox
        username={currentUser.username}
        parentId={id}
        placeholder="Post your reply"
      />

      {/* Replies */}
      <PostFeed posts={repliesWithState} emptyMessage="No replies yet." />
    </>
  );
}
```

- [ ] **Step 2: Test manually**

Create a post, click on it — should see thread view with reply box and any replies.

- [ ] **Step 3: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/app/\(main\)/post/
git commit -m "feat: add thread view page with parent chain and replies"
```

---

## Task 15: Seed Data

**Files:**
- Create: `chirp/prisma/seed.ts`

- [ ] **Step 1: Create seed file**

Create `chirp/prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  // Clean existing data
  await db.like.deleteMany();
  await db.follow.deleteMany();
  await db.post.deleteMany();
  await db.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  // Create users
  const alice = await db.user.create({
    data: {
      email: "alice@example.com",
      username: "alice",
      displayName: "Alice Chen",
      bio: "Full-stack developer. Building things with Next.js and Prisma. Coffee enthusiast.",
      passwordHash,
    },
  });

  const bob = await db.user.create({
    data: {
      email: "bob@example.com",
      username: "bob",
      displayName: "Bob Rivera",
      bio: "Open source contributor. Rust and TypeScript. Dog person.",
      passwordHash,
    },
  });

  const carol = await db.user.create({
    data: {
      email: "carol@example.com",
      username: "carol",
      displayName: "Carol Park",
      bio: "Product designer turned developer. Making the web more beautiful.",
      passwordHash,
    },
  });

  const dave = await db.user.create({
    data: {
      email: "dave@example.com",
      username: "dave",
      displayName: "Dave Kim",
      bio: "DevOps engineer. Automating everything. Currently obsessed with Kubernetes.",
      passwordHash,
    },
  });

  const eve = await db.user.create({
    data: {
      email: "eve@example.com",
      username: "eve",
      displayName: "Eve Johnson",
      bio: "Security researcher by day, indie hacker by night.",
      passwordHash,
    },
  });

  // Follow relationships
  await db.follow.createMany({
    data: [
      { followerId: alice.id, followingId: bob.id },
      { followerId: alice.id, followingId: carol.id },
      { followerId: alice.id, followingId: eve.id },
      { followerId: bob.id, followingId: alice.id },
      { followerId: bob.id, followingId: carol.id },
      { followerId: carol.id, followingId: alice.id },
      { followerId: carol.id, followingId: dave.id },
      { followerId: dave.id, followingId: alice.id },
      { followerId: dave.id, followingId: bob.id },
      { followerId: eve.id, followingId: alice.id },
      { followerId: eve.id, followingId: carol.id },
    ],
  });

  // Posts
  const post1 = await db.post.create({
    data: {
      content: "Just discovered that Next.js Server Components can fetch data directly in the component. No useEffect, no loading states to manage. The future is wild. 🤯",
      authorId: alice.id,
    },
  });

  const post2 = await db.post.create({
    data: {
      content: "Hot take: the best code is the code you delete. Just removed 400 lines and the app is faster and easier to understand.",
      authorId: bob.id,
    },
  });

  const post3 = await db.post.create({
    data: {
      content: "Pair programming with AI is like having a colleague who never gets tired, never judges your questions, and always remembers the docs. 10/10 would recommend.",
      authorId: carol.id,
    },
  });

  const post4 = await db.post.create({
    data: {
      content: "PSA: If your CI pipeline takes more than 10 minutes, it's too slow. We got ours down to 3 minutes by parallelizing tests and caching dependencies.",
      authorId: dave.id,
    },
  });

  const post5 = await db.post.create({
    data: {
      content: "Found a fun XSS vulnerability in a popular npm package today. Responsibly disclosed, patch incoming. Always sanitize your inputs, folks! 🔒",
      authorId: eve.id,
    },
  });

  await db.post.create({
    data: {
      content: "TypeScript tip: use `satisfies` instead of type annotations when you want type checking without widening. Game changer for config objects.",
      authorId: alice.id,
    },
  });

  await db.post.create({
    data: {
      content: "Just hit 1000 GitHub stars on my side project. Started it as a weekend hack 6 months ago. Consistency > inspiration.",
      authorId: bob.id,
    },
  });

  await db.post.create({
    data: {
      content: "Design systems aren't about making everything look the same. They're about making the right things consistent so you can be creative where it matters.",
      authorId: carol.id,
    },
  });

  await db.post.create({
    data: {
      content: "Kubernetes is just someone else's computer managing your containers that run on someone else's computers. We've come full circle. 😄",
      authorId: dave.id,
    },
  });

  await db.post.create({
    data: {
      content: "The best security feature is the one developers actually use. If your auth flow is annoying, people will find workarounds.",
      authorId: eve.id,
    },
  });

  // Replies
  await db.post.create({
    data: {
      content: "Completely agree! Server Components changed how I think about data fetching. No more waterfall requests.",
      authorId: bob.id,
      parentId: post1.id,
    },
  });

  await db.post.create({
    data: {
      content: "This is so true. I spent a week adding features nobody asked for, then spent a day removing them. The app was better after the removal.",
      authorId: alice.id,
      parentId: post2.id,
    },
  });

  await db.post.create({
    data: {
      content: "What tools do you use? I've been trying GitHub Copilot but curious about other options.",
      authorId: dave.id,
      parentId: post3.id,
    },
  });

  // Likes
  await db.like.createMany({
    data: [
      { userId: bob.id, postId: post1.id },
      { userId: carol.id, postId: post1.id },
      { userId: dave.id, postId: post1.id },
      { userId: eve.id, postId: post1.id },
      { userId: alice.id, postId: post2.id },
      { userId: carol.id, postId: post2.id },
      { userId: eve.id, postId: post2.id },
      { userId: alice.id, postId: post3.id },
      { userId: bob.id, postId: post3.id },
      { userId: dave.id, postId: post3.id },
      { userId: eve.id, postId: post3.id },
      { userId: alice.id, postId: post4.id },
      { userId: bob.id, postId: post4.id },
      { userId: alice.id, postId: post5.id },
      { userId: carol.id, postId: post5.id },
    ],
  });

  // Reposts
  await db.post.create({
    data: { content: null, authorId: carol.id, repostOf: post1.id },
  });

  await db.post.create({
    data: { content: null, authorId: alice.id, repostOf: post5.id },
  });

  console.log("Seed data created successfully!");
  console.log("Login credentials for all users: password123");
  console.log("Users: alice, bob, carol, dave, eve");
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
```

- [ ] **Step 2: Add seed command to package.json**

Add to `chirp/package.json`:

```json
"prisma": {
  "seed": "npx tsx prisma/seed.ts"
}
```

- [ ] **Step 3: Install tsx and run seed**

```bash
cd /Users/mikelady/dev/superpowers/chirp
npm install -D tsx
npx prisma db seed
```

Expected: "Seed data created successfully!"

- [ ] **Step 4: Test manually**

Log in as `alice@example.com` / `password123`. Should see populated timeline with posts from followed users.

- [ ] **Step 5: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add prisma/seed.ts package.json
git commit -m "feat: add seed data with demo users, posts, follows, and likes"
```

---

## Task 16: Logout & Final Polish

**Files:**
- Modify: `chirp/src/components/layout/sidebar.tsx`

- [ ] **Step 1: Add logout to sidebar**

Add a logout button to the user section at the bottom of `chirp/src/components/layout/sidebar.tsx`. Import `logout` from `@/actions/auth` and add a form with a button that calls the logout action:

```tsx
// Add to the bottom of the sidebar, replace the existing user section:
<div className="mt-auto">
  <div className="flex items-center gap-3 mb-3">
    <Avatar username={user.username} size="sm" />
    <div>
      <p className="text-sm font-semibold text-gray-900">
        {user.displayName}
      </p>
      <p className="text-xs text-gray-500">@{user.username}</p>
    </div>
  </div>
  <form action={logoutAction}>
    <button
      type="submit"
      className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
    >
      Log out
    </button>
  </form>
</div>
```

Where `logoutAction` is:

```tsx
import { logout } from "@/actions/auth";

// Inside the component, before the return:
async function logoutAction() {
  "use server";
  await logout();
}
```

- [ ] **Step 2: Test the full flow manually**

1. Start dev server: `npm run dev`
2. Visit `/login` — log in as alice (alice@example.com / password123)
3. See populated home timeline with posts from alice, bob, carol, eve
4. Compose a new post — appears at top of feed
5. Like a post — heart fills, count increments
6. Click on a post — see thread view with replies
7. Reply to a post — reply appears in thread
8. Visit alice's profile — see banner, bio, stats, posts
9. Visit bob's profile — see follow button, click it
10. Log out — redirected to login

- [ ] **Step 3: Commit**

```bash
cd /Users/mikelady/dev/superpowers/chirp
git add src/components/layout/sidebar.tsx
git commit -m "feat: add logout button to sidebar"
```

---

## Summary

| Task | Description | Key Files |
|------|-------------|-----------|
| 1 | Project scaffolding | Next.js, Tailwind, Vitest config |
| 2 | Prisma schema & DB | schema.prisma, db.ts |
| 3 | Zod validators | validators.ts + tests |
| 4 | Auth helpers | auth.ts + tests |
| 5 | Auth server actions | actions/auth.ts + tests |
| 6 | Auth middleware | middleware.ts |
| 7 | UI primitives | Button, Input, Avatar |
| 8 | Auth pages | Login, Register |
| 9 | Main layout | Sidebar, RightPanel, MobileNav |
| 10 | Post server actions | actions/posts.ts + tests |
| 11 | Post components | PostCard, PostActions, ComposeBox, PostFeed |
| 12 | Home timeline | home/page.tsx |
| 13 | Profile page | [username]/page.tsx, ProfileHeader, FollowButton |
| 14 | Thread view | post/[id]/page.tsx |
| 15 | Seed data | seed.ts |
| 16 | Logout & polish | Sidebar update, full flow test |
