import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { QDayClock } from "@/components/qday-clock";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar email={session.email} />
      <main className="flex-1 min-w-0">
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-[var(--bg)]/85 px-8 backdrop-blur-md">
          <QDayClock compact />
          <Link
            href="/dashboard/scans"
            className="inline-flex items-center gap-2 rounded-[3px] border border-line-strong px-3 py-1.5 text-xs text-dim hover:text-ink hover:border-ink transition-colors"
          >
            <span className="text-brand">+</span> New scan
          </Link>
        </div>
        <div className="mx-auto max-w-6xl px-8 py-10">{children}</div>
      </main>
    </div>
  );
}
