import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function MobileNav() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white flex justify-around py-3 z-50">
      <Link href="/home" className="text-xl">
        🏠
      </Link>
      <span className="text-xl opacity-40 cursor-not-allowed">🔍</span>
      <span className="text-xl opacity-40 cursor-not-allowed">🔔</span>
      <Link href={`/${user.username}`} className="text-xl">
        👤
      </Link>
    </nav>
  );
}
