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
