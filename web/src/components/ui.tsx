import clsx from "clsx";
import { severityMeta, sourceMeta } from "@/lib/risk";
import type { Severity, SourceKind } from "@/lib/cbom";

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <section className={clsx("panel p-6", className)}>{children}</section>;
}

export function SectionTitle({
  eyebrow,
  title,
  hint,
}: {
  eyebrow?: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="mb-5">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl tracking-tight text-ink">{title}</h2>
        {hint && <span className="font-mono text-[11px] text-faint">{hint}</span>}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent,
  delay = 0,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  delay?: number;
}) {
  return (
    <div
      className="panel panel-hover relative p-5 animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <span className="h-1.5 w-1.5" style={{ background: accent ?? "var(--line-strong)" }} />
      </div>
      <p
        className="font-display text-4xl mt-3 tracking-tight tabular-nums leading-none"
        style={{ color: accent ?? "var(--text)" }}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-dim mt-2">{sub}</p>}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const m = severityMeta[severity as Severity] ?? severityMeta.info;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[2px] px-2 py-0.5 text-[10.5px] font-medium font-mono uppercase tracking-wider"
      style={{
        color: m.text,
        background: `color-mix(in srgb, ${m.color} 9%, transparent)`,
        border: `1px solid color-mix(in srgb, ${m.color} 28%, transparent)`,
      }}
    >
      <span className="h-1.5 w-1.5" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function SourceTag({ source }: { source: string }) {
  const m = sourceMeta[source as SourceKind] ?? { label: source, icon: "•" };
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-dim">
      <span className="font-mono text-faint">{m.icon}</span>
      {m.label}
    </span>
  );
}

export function MeterBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="h-1.5 w-full overflow-hidden" style={{ background: "rgba(22,20,13,0.08)" }}>
      <div
        className="h-full transition-[width] duration-700"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="panel p-14 text-center lattice">
      <p className="font-display text-xl text-ink">{title}</p>
      {hint && <p className="text-sm text-dim mt-2 max-w-md mx-auto">{hint}</p>}
    </div>
  );
}
