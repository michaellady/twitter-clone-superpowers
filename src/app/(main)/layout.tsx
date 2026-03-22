import { Sidebar } from "@/components/layout/sidebar";
import { RightPanel } from "@/components/layout/right-panel";
import { MobileNav } from "@/components/layout/mobile-nav";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-center min-h-screen">
      <Sidebar />
      <main className="flex-1 max-w-[600px] border-r border-gray-200 bg-white min-h-screen">
        {children}
      </main>
      <RightPanel />
      <MobileNav />
    </div>
  );
}
