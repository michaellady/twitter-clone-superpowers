# Chirp — Twitter Clone Design Spec

## Overview

Chirp is a Twitter clone built as a learning/portfolio project. It demonstrates modern full-stack web development with Next.js, focusing on the core tweet/timeline experience with clean, idiomatic patterns.

## Tech Stack

- **Framework:** Next.js 14+ (App Router, Server Components, Server Actions)
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Styling:** Tailwind CSS
- **Auth:** Email/password with bcrypt + JWT in HTTP-only cookies

## Architecture

### Approach: App Router + Server Components + Server Actions

- Server Components are the default — they fetch data directly, no API layer needed for reads
- Client Components only where interactivity is required (like buttons, compose box, follow button)
- Server Actions handle all mutations, grouped by domain in `src/actions/`
- Auth via Next.js middleware + stateless JWT — no database call per request

### Project Structure

```
chirp/
├── src/
│   ├── app/
│   │   ├── (auth)/             # Route group: login, register (minimal centered layout)
│   │   ├── (main)/             # Route group: authenticated pages (sidebar layout)
│   │   │   ├── home/           # Timeline feed
│   │   │   ├── [username]/     # Profile pages
│   │   │   └── post/[id]/      # Single post / thread view
│   │   ├── layout.tsx          # Root layout
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                 # Generic UI primitives (button, avatar, input, etc.)
│   │   ├── post/               # PostCard, ComposeBox, ActionButtons
│   │   ├── layout/             # Sidebar, MobileNav
│   │   └── profile/            # ProfileHeader, FollowButton
│   ├── lib/
│   │   ├── db.ts               # Prisma client singleton
│   │   ├── auth.ts             # Hash, verify, JWT create/verify, getCurrentUser()
│   │   └── validators.ts       # Zod schemas for input validation
│   └── actions/
│       ├── auth.ts             # Register, login, logout
│       └── posts.ts            # Create post, like, repost, reply
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── public/
└── package.json
```

## Data Model

### User

| Field        | Type     | Notes                  |
|-------------|----------|------------------------|
| id          | String   | cuid, primary key      |
| email       | String   | unique                 |
| username    | String   | unique                 |
| displayName | String   |                        |
| bio         | String?  | optional               |
| avatarUrl   | String?  | optional               |
| passwordHash| String   |                        |
| createdAt   | DateTime | auto                   |

### Post

| Field     | Type     | Notes                              |
|-----------|----------|------------------------------------|
| id        | String   | cuid, primary key                  |
| content   | String?  | VarChar(280), null for plain reposts |
| createdAt | DateTime | auto                               |
| authorId  | String   | FK → User                          |
| parentId  | String?  | FK → Post (self-relation, replies) |
| repostOf  | String?  | FK → Post (self-relation, reposts) |

- Replies are posts with a `parentId` — no separate table
- Reposts are posts with a `repostOf` pointing to the original
- A repost with content = quote tweet (not in v1 scope)

### Like

| Field   | Type     | Notes                          |
|---------|----------|--------------------------------|
| id      | String   | cuid, primary key              |
| userId  | String   | FK → User                      |
| postId  | String   | FK → Post                      |
| createdAt| DateTime| auto                           |

- Unique constraint on (userId, postId) — one like per user per post

### Follow

| Field       | Type     | Notes                              |
|-------------|----------|------------------------------------|
| id          | String   | cuid, primary key                  |
| followerId  | String   | FK → User                          |
| followingId | String   | FK → User                          |
| createdAt   | DateTime | auto                               |

- Unique constraint on (followerId, followingId) — can't follow someone twice

## Authentication

1. **Register:** Email + username + password → bcrypt hash → create User → JWT cookie → redirect `/home`
2. **Login:** Email + password → verify hash → JWT cookie → redirect `/home`
3. **Session:** JWT in HTTP-only, secure, SameSite=Lax cookie. Payload: `{ userId, username }`. Expires 7 days.
4. **Middleware:** Runs on `(main)` routes. Validates JWT — redirects to `/login` if invalid/missing. No DB call.
5. **Logout:** Clear cookie → redirect `/login`
6. **getCurrentUser():** Server-side helper reads cookie, verifies JWT, fetches User from DB. Called directly in Server Components.

**Not included:** email verification, password reset, OAuth, refresh token rotation.

## Core Features

### Timeline (Home Feed)

- Server Component fetches posts from followed users, reverse chronological order
- Includes: author info, like count, reply count, repost count, whether current user liked/reposted
- Cursor-based pagination via "Load more" button (not infinite scroll)
- Cursor: last post's `createdAt`

### Compose Post

- Client Component: character counter, submit handling
- Server Action: Zod validation (non-empty, max 280 chars) → create Post → `revalidatePath("/home")`

### Like

- Client Component with optimistic UI
- Click toggles like (create or delete in DB)
- UI updates immediately, reverts on server failure

### Reply

- Same as compose, but Server Action sets `parentId`
- Reply appears in thread view at `/post/[id]`

### Repost

- Client Component creates a Post with `repostOf` set and `content` set to null (plain repost)
- Repost Server Action uses a separate Zod schema that requires `repostOf` and forbids content — distinct from the compose post schema which requires non-empty content
- No quote tweets in v1

### Profile Page (`/[username]`)

- Server Component: user info, posts, follower/following counts
- Tabs: Posts, Replies, Likes
- Follow/Unfollow button (Client Component)

### Thread View (`/post/[id]`)

- Server Component: the post, parent chain (up to 3 levels), replies below

## UI Design

### Visual Direction

Modern clean light theme:
- Light background (#fafafa / #fff)
- Rounded corners throughout
- Subtle gradients for accents (purple-to-indigo: #667eea → #764ba2)
- Clean typography with system font stack
- Warm, colorful avatar gradients as default avatars (generated from username hash). No image upload — `avatarUrl` field reserved for future use but always null in v1

### Layout

**Desktop (3-column):**
- Left sidebar (220px): Logo, navigation (Home, Profile — Explore and Notifications shown as disabled/placeholder nav items for visual completeness), Post button, current user
- Center feed (max 600px): Sticky header, compose box, post feed
- Right sidebar (280px): "Who to follow" suggestions (random users not yet followed by current user, max 3)

**Mobile (single column):**
- Top bar: avatar, logo, centered
- Compact compose area
- Full-width feed
- Bottom tab bar: Home, Profile (Explore and Notifications shown as disabled placeholders)

### Styling

Tailwind CSS for all styling. No separate CSS files beyond `globals.css` for base resets and CSS custom properties.

## Seed Data

`prisma/seed.ts` creates:
- 5-6 demo users with varied avatars and bios
- 15-20 posts with realistic content
- Follow relationships between users
- Some likes and replies for populated feel

## Out of Scope (v1)

- Notifications
- Search / Explore
- Direct messages
- Media uploads
- Quote tweets
- Bookmarks
- Hashtags / trending
- Email verification / password reset
- Real-time updates (WebSockets)
- Infinite scroll
- Dark mode toggle
- Admin panel
- Rate limiting

## Testing Strategy

- Unit tests for auth helpers (hash, verify, JWT)
- Integration tests for Server Actions (create post, like, follow)
- Prisma test database for isolated test runs
