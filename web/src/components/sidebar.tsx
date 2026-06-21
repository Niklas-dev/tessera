"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Wordmark } from "./brand";
import { logout } from "@/app/(auth)/actions";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: GridIcon },
  { href: "/dashboard/inventory", label: "Inventory", icon: ListIcon },
  { href: "/dashboard/risk", label: "Risk Mosaic", icon: MosaicIcon },
  { href: "/dashboard/compliance", label: "Compliance", icon: ShieldIcon },
  { href: "/dashboard/scans", label: "Scans", icon: PulseIcon },
];

const WORKSPACE = [{ href: "/dashboard/settings", label: "Settings", icon: GearIcon }];

export function Sidebar({ email }: { email: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-[244px] flex-col border-r border-line bg-[var(--panel)] px-4 py-6 sticky top-0 shrink-0">
      <div className="px-2">
        <Wordmark size={26} />
      </div>

      <nav className="mt-10 flex flex-col gap-0.5">
        <p className="eyebrow px-3 mb-2.5">Posture</p>
        {NAV.map((item) => (
          <NavItem key={item.href} item={item} pathname={pathname} />
        ))}
        <div className="rule mx-3 my-5" />
        <p className="eyebrow px-3 mb-2.5">Workspace</p>
        {WORKSPACE.map((item) => (
          <NavItem key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="mt-auto">
        <div className="rule mb-4" />
        <div className="flex items-center gap-3 px-2 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[rgba(28,43,214,0.1)] text-brand font-mono text-[11px]">
            {email.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-ink">{email}</p>
            <p className="text-[11px] text-faint">Workspace owner</p>
          </div>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="w-full rounded-[3px] border border-line px-3 py-2 text-xs text-dim hover:text-ink hover:border-line-strong transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}

function NavItem({
  item,
  pathname,
}: {
  item: { href: string; label: string; icon: () => React.ReactNode };
  pathname: string;
}) {
  const active =
    item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={clsx(
        "group relative flex items-center gap-3 rounded-[3px] py-2.5 pl-3.5 pr-3 text-sm transition-colors",
        active ? "text-ink bg-[rgba(28,43,214,0.05)]" : "text-dim hover:text-ink",
      )}
    >
      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-brand" />}
      <span className={clsx(active ? "text-brand" : "text-faint group-hover:text-dim")}>
        <Icon />
      </span>
      <span className="font-medium">{item.label}</span>
    </Link>
  );
}

function GearIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}
function GridIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}
function ListIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" strokeLinecap="round" />
    </svg>
  );
}
function MosaicIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3l9 5.2v7.6L12 21l-9-5.2V8.2z" />
      <path d="M12 3v18M3 8.2l9 5.2 9-5.2" strokeOpacity="0.55" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 3l7 3v5c0 4.4-3 8.2-7 10-4-1.8-7-5.6-7-10V6z" />
      <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function PulseIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 12h4l2-6 4 12 2-6h6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
