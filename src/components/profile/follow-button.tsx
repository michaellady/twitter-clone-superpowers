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
