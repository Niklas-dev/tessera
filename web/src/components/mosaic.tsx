"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { severityMeta, threatMeta, sourceMeta, SEVERITY_ORDER, compareSeverity } from "@/lib/risk";
import type { Severity, SourceKind, QuantumThreat } from "@/lib/cbom";

export interface Tile {
  id: string;
  name: string;
  severity: string;
  threat: string;
  source: string;
  location: string;
  line: number | null;
  primitive: string;
  recommendation: string | null;
  vulnerable: boolean;
}

type GroupBy = "severity" | "source" | "primitive";

const HEX_W = 50;
const HEX_H = 58;
const GAP = 5;
const ADV = HEX_W + GAP; // horizontal advance
const ROW_OVERLAP = -(HEX_H * 0.25 - GAP); // pull rows up to interlock

export function Mosaic({ tiles }: { tiles: Tile[] }) {
  const [groupBy, setGroupBy] = useState<GroupBy>("severity");
  const [filter, setFilter] = useState<string>("all");
  const [pinned, setPinned] = useState<Tile | null>(null);
  const [hovered, setHovered] = useState<Tile | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const cols = useColumns(containerRef);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: tiles.length };
    for (const t of tiles) c[t.severity] = (c[t.severity] ?? 0) + 1;
    return c;
  }, [tiles]);

  const shown = useMemo(
    () => (filter === "all" ? tiles : tiles.filter((t) => t.severity === filter)),
    [tiles, filter],
  );

  const groups = useMemo(() => buildGroups(shown, groupBy), [shown, groupBy]);
  const insight = useMemo(() => buildInsight(tiles), [tiles]);

  const focus = hovered ?? pinned;
  const active = pinned ?? hovered;

  let renderIndex = 0;

  return (
    <div>
      {/* Insight header */}
      <div className="panel p-5 mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 lattice">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-crit opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-crit" />
          </span>
          <p className="text-sm text-ink">{insight.headline}</p>
        </div>
        <div className="h-6 w-px bg-line hidden sm:block" />
        <p className="text-sm text-dim">{insight.detail}</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", ...SEVERITY_ORDER] as string[]).map((s) => (
            <Chip
              key={s}
              active={filter === s}
              onClick={() => setFilter(s)}
              label={s === "all" ? "All" : severityMeta[s as Severity].label}
              count={s === "all" ? counts.all : counts[s] ?? 0}
              color={s === "all" ? "var(--brand)" : severityMeta[s as Severity].color}
            />
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line p-1">
          <span className="px-2 text-[11px] font-mono uppercase tracking-wider text-faint">Group</span>
          {(["severity", "source", "primitive"] as GroupBy[]).map((g) => (
            <button
              key={g}
              onClick={() => setGroupBy(g)}
              className={clsx(
                "rounded-md px-2.5 py-1.5 text-xs capitalize transition-colors",
                groupBy === g ? "bg-[rgba(28,43,214,0.1)] text-brand" : "text-dim hover:text-ink",
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_312px] gap-7 items-start">
        {/* Honeycomb */}
        <div ref={containerRef} className="min-h-[200px]">
          <motion.div key={`${groupBy}-${filter}`} className="space-y-8">
            {groups.map((group) => {
              const rows = chunk(group.tiles, cols);
              return (
                <div key={group.key}>
                  <GroupHeader group={group} />
                  <div
                    className="flex flex-col"
                    style={{ paddingLeft: ADV / 2, paddingBottom: HEX_H * 0.25 }}
                  >
                    {rows.map((row, ri) => (
                      <div
                        key={ri}
                        className="flex"
                        style={{
                          gap: GAP,
                          marginTop: ri === 0 ? 0 : ROW_OVERLAP,
                          marginLeft: ri % 2 === 1 ? ADV / 2 : 0,
                        }}
                      >
                        {row.map((t) => {
                          const idx = renderIndex++;
                          return (
                            <Hex
                              key={t.id}
                              tile={t}
                              index={idx}
                              dim={!!focus && focus.id !== t.id}
                              selected={pinned?.id === t.id}
                              onHover={setHovered}
                              onLeave={() => setHovered(null)}
                              onPin={() => setPinned((p) => (p?.id === t.id ? null : t))}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {shown.length === 0 && (
              <p className="text-sm text-dim py-10 text-center">No assets at this severity.</p>
            )}
          </motion.div>
        </div>

        {/* Detail panel */}
        <div className="lg:sticky lg:top-20">
          <DetailCard tile={active} pinned={!!pinned} />
        </div>
      </div>
    </div>
  );
}

function Hex({
  tile,
  index,
  dim,
  selected,
  onHover,
  onLeave,
  onPin,
}: {
  tile: Tile;
  index: number;
  dim: boolean;
  selected: boolean;
  onHover: (t: Tile) => void;
  onLeave: () => void;
  onPin: () => void;
}) {
  const m = severityMeta[tile.severity as Severity] ?? severityMeta.info;
  const fill = tile.vulnerable
    ? `color-mix(in srgb, ${m.color} 82%, #fbf8f1)`
    : `color-mix(in srgb, ${m.color} 14%, #fbf8f1)`;
  const ring = selected
    ? `color-mix(in srgb, ${m.color} 95%, #fff)`
    : `color-mix(in srgb, ${m.color} ${tile.vulnerable ? 55 : 32}%, transparent)`;

  return (
    <motion.button
      type="button"
      aria-label={`${tile.name} — ${m.label}`}
      initial={{ opacity: 0, scale: 0.2 }}
      animate={{ opacity: dim ? 0.32 : 1, scale: 1 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.008, 0.45), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.22, opacity: 1, zIndex: 20 }}
      whileTap={{ scale: 1.1 }}
      onMouseEnter={() => onHover(tile)}
      onMouseLeave={onLeave}
      onFocus={() => onHover(tile)}
      onClick={onPin}
      className={clsx(
        "hex relative shrink-0 outline-none",
        tile.severity === "critical" && tile.vulnerable && "pulse-crit",
      )}
      style={{
        width: HEX_W,
        height: HEX_H,
        background: ring,
      }}
    >
      {/* inner hex creates a crisp grout ring */}
      <span
        className="hex absolute inset-[2px] block"
        style={{
          background: fill,
          boxShadow: selected ? `inset 0 0 0 100px color-mix(in srgb, ${m.color} 12%, transparent)` : undefined,
        }}
      />
    </motion.button>
  );
}

function GroupHeader({ group }: { group: Group }) {
  const total = group.tiles.length;
  return (
    <div className="flex items-center gap-3 mb-3">
      <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: group.color }} />
      <h3 className="font-display text-sm font-semibold text-ink">{group.label}</h3>
      <span className="font-mono text-xs text-faint">{total}</span>
      <div className="ml-1 flex h-1.5 flex-1 max-w-[180px] overflow-hidden bg-[rgba(22,20,13,0.08)]">
        {SEVERITY_ORDER.map((s) => {
          const n = group.tiles.filter((t) => t.severity === s).length;
          if (n === 0) return null;
          return (
            <span
              key={s}
              style={{ width: `${(n / total) * 100}%`, background: severityMeta[s as Severity].color }}
            />
          );
        })}
      </div>
    </div>
  );
}

function DetailCard({ tile, pinned }: { tile: Tile | null; pinned: boolean }) {
  const [copied, setCopied] = useState(false);

  if (!tile) {
    return (
      <div className="panel p-6 text-center lattice">
        <div className="hex mx-auto mb-4 h-12 w-[42px]" style={{ background: "rgba(22,20,13,0.08)" }} />
        <p className="text-sm text-dim">Hover a tile to inspect an asset.</p>
        <p className="text-xs text-faint mt-1">Click to pin it.</p>
      </div>
    );
  }

  const m = severityMeta[tile.severity as Severity] ?? severityMeta.info;
  const threat = threatMeta[tile.threat as QuantumThreat] ?? threatMeta.unknown;
  const src = sourceMeta[tile.source as SourceKind] ?? { label: tile.source, icon: "•" };
  const loc = tile.line ? `${tile.location}:${tile.line}` : tile.location;

  const copy = async () => {
    await navigator.clipboard.writeText(loc);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <motion.div
      key={tile.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="panel p-6"
      style={{ borderColor: `color-mix(in srgb, ${m.color} 30%, var(--line))` }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
          <span className="font-mono text-[11px] uppercase tracking-wide" style={{ color: m.text }}>
            {m.label}
          </span>
        </div>
        {pinned && <span className="font-mono text-[10px] uppercase tracking-wide text-faint">Pinned</span>}
      </div>

      <h3 className="font-display text-2xl font-semibold text-ink leading-tight">{tile.name}</h3>
      <p className="text-xs text-dim mt-1.5">{threat.label} — {threat.blurb}</p>

      <dl className="mt-5 space-y-2.5 text-sm">
        <Row label="Primitive" value={prettyPrimitive(tile.primitive)} />
        <Row label="Source" value={`${src.icon}  ${src.label}`} />
        <div className="flex items-start justify-between gap-3">
          <dt className="text-faint shrink-0">Location</dt>
          <dd className="text-right">
            <button
              onClick={copy}
              className="font-mono text-xs text-dim hover:text-brand break-all transition-colors"
              title="Copy location"
            >
              {copied ? "copied ✓" : loc}
            </button>
          </dd>
        </div>
      </dl>

      {tile.recommendation ? (
        <div className="mt-5 rounded-[4px] border border-[rgba(28,43,214,0.22)] bg-[rgba(28,43,214,0.05)] p-3.5">
          <p className="eyebrow mb-1.5 text-brand">Recommended migration</p>
          <p className="text-sm text-ink leading-snug">{tile.recommendation}</p>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-line p-3.5">
          <p className="text-sm text-dim">Already quantum-safe — no action needed.</p>
        </div>
      )}
    </motion.div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-faint shrink-0">{label}</dt>
      <dd className="text-right text-dim">{value}</dd>
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
  count,
  color,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all",
        active ? "text-ink" : "text-dim hover:text-ink border-line",
      )}
      style={
        active
          ? {
              borderColor: `color-mix(in srgb, ${color} 50%, transparent)`,
              background: `color-mix(in srgb, ${color} 12%, transparent)`,
            }
          : undefined
      }
    >
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
      <span className="font-mono text-faint">{count}</span>
    </button>
  );
}

interface Group {
  key: string;
  label: string;
  color: string;
  tiles: Tile[];
}

function buildGroups(tiles: Tile[], groupBy: GroupBy): Group[] {
  const sortTiles = (a: Tile, b: Tile) =>
    compareSeverity(a.severity, b.severity) || a.name.localeCompare(b.name);

  if (groupBy === "severity") {
    return SEVERITY_ORDER.map((s) => ({
      key: s,
      label: severityMeta[s as Severity].label,
      color: severityMeta[s as Severity].color,
      tiles: tiles.filter((t) => t.severity === s).sort(sortTiles),
    })).filter((g) => g.tiles.length > 0);
  }

  const map = new Map<string, Tile[]>();
  for (const t of tiles) {
    const key = groupBy === "source" ? t.source : t.primitive;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }
  return [...map.entries()]
    .map(([key, ts]) => ({
      key,
      label:
        groupBy === "source"
          ? sourceMeta[key as SourceKind]?.label ?? key
          : prettyPrimitive(key),
      color: "var(--brand)",
      tiles: ts.sort(sortTiles),
    }))
    .sort(
      (a, b) =>
        b.tiles.filter((t) => t.vulnerable).length - a.tiles.filter((t) => t.vulnerable).length ||
        b.tiles.length - a.tiles.length,
    );
}

function buildInsight(tiles: Tile[]): { headline: string; detail: string } {
  const crit = tiles.filter((t) => t.severity === "critical").length;
  const vuln = tiles.filter((t) => t.vulnerable).length;

  const primCount = new Map<string, number>();
  for (const t of tiles) {
    if (t.vulnerable) primCount.set(t.primitive, (primCount.get(t.primitive) ?? 0) + 1);
  }
  const top = [...primCount.entries()].sort((a, b) => b[1] - a[1])[0];

  const headline =
    crit > 0
      ? `${crit} critical asset${crit === 1 ? "" : "s"} exposed to Harvest-Now-Decrypt-Later.`
      : vuln > 0
        ? `${vuln} quantum-vulnerable asset${vuln === 1 ? "" : "s"} to migrate.`
        : "No quantum-vulnerable cryptography detected.";

  const detail = top
    ? `Largest exposure: ${prettyPrimitive(top[0])} (${top[1]} asset${top[1] === 1 ? "" : "s"}).`
    : "Your inventory is quantum-safe.";

  return { headline, detail };
}

function chunk<T>(arr: T[], size: number): T[][] {
  if (size < 1) return [arr];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function useColumns(ref: React.RefObject<HTMLDivElement | null>): number {
  const [cols, setCols] = useState(8);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth - ADV; // account for odd-row offset padding
      setCols(Math.max(3, Math.floor((w + GAP) / ADV)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return cols;
}

function prettyPrimitive(p: string) {
  return p.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
