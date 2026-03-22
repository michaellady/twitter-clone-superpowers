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
