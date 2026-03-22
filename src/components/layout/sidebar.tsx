import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/actions/auth";

export async function Sidebar() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <aside className="hidden md:flex flex-col w-[220px] h-screen sticky top-0 border-r border-gray-200 bg-white p-5">
      <Link
        href="/home"
        className="text-2xl font-extrabold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent mb-8"
      >
        🐦 Chirp
      </Link>

      <nav className="flex flex-col gap-1">
        <Link
          href="/home"
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] font-semibold text-[#667eea] bg-[#f0f0ff]"
        >
          🏠 Home
        </Link>
        <span className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-400 cursor-not-allowed">
          🔍 Explore
        </span>
        <span className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-400 cursor-not-allowed">
          🔔 Notifications
        </span>
        <Link
          href={`/${user.username}`}
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-[15px] text-gray-600 hover:bg-gray-100"
        >
          👤 Profile
        </Link>
      </nav>

      <Link href="/home" className="mt-6">
        <Button className="w-full" size="lg">
          Post
        </Button>
      </Link>

      <div className="mt-auto">
        <div className="flex items-center gap-3 mb-3">
          <Avatar username={user.username} size="sm" />
          <div>
            <p className="text-sm font-semibold text-gray-900">
              {user.displayName}
            </p>
            <p className="text-xs text-gray-500">@{user.username}</p>
          </div>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
          >
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}
