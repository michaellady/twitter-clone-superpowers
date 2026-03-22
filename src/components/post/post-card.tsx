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
      _count?: { replies: number; likes: number; reposts: number };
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
