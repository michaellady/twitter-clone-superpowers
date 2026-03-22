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
    _count?: { replies: number; likes: number; reposts: number };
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
