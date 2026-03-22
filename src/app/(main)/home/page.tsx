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
