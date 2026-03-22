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
