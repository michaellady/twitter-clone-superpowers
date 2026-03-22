import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";

export async function RightPanel() {
  const user = await getCurrentUser();
  if (!user) return null;

  const suggestions = await db.user.findMany({
    where: {
      id: { not: user.id },
      followers: { none: { followerId: user.id } },
    },
    take: 3,
  });

  return (
    <aside className="hidden lg:block w-[280px] h-screen sticky top-0 p-5">
      {suggestions.length > 0 && (
        <div className="bg-gray-50 rounded-2xl p-4">
          <h3 className="font-bold text-lg text-gray-900 mb-4">
            Who to follow
          </h3>
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <Link href={`/${s.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                  <Avatar username={s.username} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {s.displayName}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      @{s.username}
                    </p>
                  </div>
                </Link>
                <Button variant="secondary" size="sm">
                  Follow
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
