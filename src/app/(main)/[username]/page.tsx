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
