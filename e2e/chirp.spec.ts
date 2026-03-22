import { test, expect, type Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/home");
}

async function logout(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL("**/login");
}

// ---------------------------------------------------------------------------
// Auth flow
// ---------------------------------------------------------------------------

test.describe("Auth flow", () => {
  test("visiting / redirects to /login", async ({ page }) => {
    await page.goto("/");
    await page.waitForURL("**/login");
    expect(page.url()).toContain("/login");
  });

  test("register a new user redirects to /home", async ({ page }) => {
    const ts = Date.now();
    const username = `testuser_${ts}`;
    await page.goto("/register");
    await page.locator('input[name="email"]').fill(`${username}@example.com`);
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="displayName"]').fill(`Test User ${ts}`);
    await page.locator('input[name="password"]').fill("password123");
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.waitForURL("**/home");
    expect(page.url()).toContain("/home");
  });

  test("logout redirects to /login", async ({ page }) => {
    await loginAs(page, "alice@example.com", "password123");
    await logout(page);
    expect(page.url()).toContain("/login");
  });

  test("login with existing user redirects to /home", async ({ page }) => {
    await loginAs(page, "alice@example.com", "password123");
    expect(page.url()).toContain("/home");
  });

  test("login with wrong password shows error", async ({ page }) => {
    await page.goto("/login");
    await page.locator('input[name="email"]').fill("alice@example.com");
    await page.locator('input[name="password"]').fill("wrongpassword");
    await page.getByRole("button", { name: "Log in" }).click();
    // Should stay on login page and show an error
    await expect(page.locator("p.text-red-500")).toBeVisible();
    expect(page.url()).toContain("/login");
  });
});

// ---------------------------------------------------------------------------
// Timeline & posting
// ---------------------------------------------------------------------------

test.describe("Timeline & posting", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, "alice@example.com", "password123");
  });

  test("home page shows compose box and posts", async ({ page }) => {
    await expect(page.locator("textarea")).toBeVisible();
    // At least one post article should be present (alice follows bob, carol, eve)
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("create a new post appears in timeline", async ({ page }) => {
    const unique = `Hello from E2E test ${Date.now()}`;
    await page.locator("textarea").fill(unique);
    // Target the compose box Post button specifically (inside main, not sidebar)
    await page.locator("main").getByRole("button", { name: "Post" }).click();
    // After posting, the textarea should clear and the post appears
    await expect(page.locator("textarea")).toHaveValue("");
    await expect(page.getByText(unique)).toBeVisible();
  });

  test("character counter shows remaining chars", async ({ page }) => {
    // Default remaining should be 280 — look inside main area
    await expect(page.locator("main").getByText("280")).toBeVisible();
    await page.locator("textarea").fill("Hello");
    await expect(page.locator("main").getByText("275")).toBeVisible();
  });

  test("empty post cannot be submitted (button disabled)", async ({ page }) => {
    // Textarea is empty by default — the Post button in the compose box should be disabled
    const postButton = page.locator("main").getByRole("button", { name: "Post" });
    await expect(postButton).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------
// Post interactions
// ---------------------------------------------------------------------------

test.describe("Post interactions", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, "bob@example.com", "password123");
  });

  test("like a post — heart fills, count increments", async ({ page }) => {
    // Find first post article with an unliked heart button
    const article = page.locator("article").first();
    const likeButton = article.getByRole("button").filter({ hasText: "🤍" }).first();
    const countBefore = parseInt(await likeButton.locator("span").textContent() ?? "0", 10);
    await likeButton.click();
    // Heart should now show as filled (❤️) — wait for it
    const likedButton = article.getByRole("button").filter({ hasText: "❤️" }).first();
    await expect(likedButton).toBeVisible();
    const countAfter = parseInt(await likedButton.locator("span").textContent() ?? "0", 10);
    expect(countAfter).toBe(countBefore + 1);
  });

  test("unlike a post — heart unfills, count decrements", async ({ page }) => {
    // Find a liked post (❤️) — the previous "like" test will have liked the first post.
    // Scroll through articles to find one that is already liked.
    const article = page.locator("article").first();

    // Ensure there's a liked button visible (from previous test or seed data)
    // If the first article shows 🤍, like it first to get it to ❤️ state
    const isUnliked = await article.getByRole("button").filter({ hasText: "🤍" }).first().isVisible()
      .catch(() => false);
    if (isUnliked) {
      await article.getByRole("button").filter({ hasText: "🤍" }).first().click();
      await expect(article.getByRole("button").filter({ hasText: "❤️" }).first()).toBeVisible();
    }

    const likedButton = article.getByRole("button").filter({ hasText: "❤️" }).first();
    await expect(likedButton).toBeVisible();
    const countBefore = parseInt(await likedButton.locator("span").textContent() ?? "0", 10);
    await likedButton.click();
    // Heart should be back to unfilled — wait for it then check count
    const unlikedButton = article.getByRole("button").filter({ hasText: "🤍" }).first();
    await expect(unlikedButton).toBeVisible();
    const countAfter = parseInt(await unlikedButton.locator("span").textContent() ?? "0", 10);
    expect(countAfter).toBe(countBefore - 1);
  });

  test("repost a post — icon turns green, count increments", async ({ page }) => {
    const article = page.locator("article").first();
    // The repost button contains 🔄 emoji and the count
    const repostButton = article.getByRole("button").filter({ hasText: "🔄" }).first();
    const countBefore = parseInt(await repostButton.locator("span").textContent() ?? "0", 10);
    await repostButton.click();
    // After repost, button should have green text class
    await expect(repostButton).toHaveClass(/text-green-600/);
    const countAfter = parseInt(await repostButton.locator("span").textContent() ?? "0", 10);
    expect(countAfter).toBe(countBefore + 1);
  });
});

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

test.describe("Profile", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, "alice@example.com", "password123");
  });

  test("visit own profile shows display name, bio, posts", async ({ page }) => {
    await page.goto("/alice");
    // Use h2 specifically — the profile header uses h2 for displayName
    await expect(page.locator("h2").filter({ hasText: "Alice Chen" })).toBeVisible();
    await expect(
      page.getByText("Full-stack developer. Building things with Next.js and Prisma. Coffee enthusiast.")
    ).toBeVisible();
    // Should have at least one post article
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("visit another user's profile shows follow button", async ({ page }) => {
    // Dave is not followed by alice per seed data (alice follows bob, carol, eve)
    await page.goto("/dave");
    // The FollowButton in the profile header (inside main)
    await expect(page.locator("main").getByRole("button", { name: "Follow" }).first()).toBeVisible();
  });

  test("follow a user — button changes to Following", async ({ page }) => {
    await page.goto("/dave");
    // Wait for page to be fully interactive
    await page.waitForLoadState("networkidle");
    // Click the Follow button in the profile header (inside main)
    const followBtn = page.locator("main").getByRole("button", { name: "Follow" }).first();
    await expect(followBtn).toBeVisible();
    await followBtn.click();
    await expect(page.locator("main").getByRole("button", { name: "Following" }).first()).toBeVisible({ timeout: 10000 });
  });

  test("unfollow a user — button changes back to Follow", async ({ page }) => {
    // Use dave — alice does NOT follow dave per seed data, so we follow then unfollow
    // (ensures this test is self-contained regardless of prior state)
    await page.goto("/dave");
    // Make sure we follow dave first (in case we don't already)
    const maybeFollow = page.locator("main").getByRole("button", { name: "Follow" }).first();
    const isNotFollowing = await maybeFollow.isVisible().catch(() => false);
    if (isNotFollowing) {
      await maybeFollow.click();
      await expect(page.locator("main").getByRole("button", { name: "Following" }).first()).toBeVisible();
    }
    // Now unfollow
    const followingBtn = page.locator("main").getByRole("button", { name: "Following" }).first();
    await followingBtn.click();
    await expect(page.locator("main").getByRole("button", { name: "Follow" }).first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Thread view
// ---------------------------------------------------------------------------

test.describe("Thread view", () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, "alice@example.com", "password123");
  });

  test("click on a post navigates to /post/[id]", async ({ page }) => {
    // Click the link that wraps the post content — href matches /post/[id]
    const postLink = page.locator("article a[href^='/post/']").first();
    await postLink.click();
    await page.waitForURL("**/post/**");
    expect(page.url()).toMatch(/\/post\//);
  });

  test("reply to a post appears in thread", async ({ page }) => {
    // Navigate to a known post's thread
    const postLink = page.locator("article a[href^='/post/']").first();
    await postLink.click();
    await page.waitForURL("**/post/**");

    const replyText = `E2E reply ${Date.now()}`;
    // The reply compose box uses placeholder "Post your reply"
    await page.getByPlaceholder("Post your reply").fill(replyText);
    await page.locator("main").getByRole("button", { name: "Post" }).click();
    await expect(page.getByText(replyText)).toBeVisible();
  });

  test("back button works", async ({ page }) => {
    const postLink = page.locator("article a[href^='/post/']").first();
    await postLink.click();
    await page.waitForURL("**/post/**");
    await page.getByRole("link", { name: /← Back/ }).click();
    await page.waitForURL("**/home");
    expect(page.url()).toContain("/home");
  });
});
