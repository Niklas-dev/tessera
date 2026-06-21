"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { SeverityBadge, SourceTag } from "./ui";
import { compareSeverity, sourceMeta } from "@/lib/risk";

export interface InvRow {
  id: string;
  name: string;
  severity: string;
  primitive: string;
  threat: string;
  keySize: number | null;
  curve: string | null;
  source: string;
  location: string;
  line: number | null;
  dataLifetime: string;
  recommendation: string | null;
}

const SOURCES = ["source-code", "certificate", "tls-endpoint"];

const lifetimeColor: Record<string, string> = {
  long: "var(--crit)",
  medium: "var(--high)",
  short: "var(--low)",
  unknown: "var(--info)",
};

export function InventoryTable({ rows }: { rows: InvRow[] }) {
  const [q, setQ] = useState("");
  const [source, setSource] = useState<string>("all");
  const [onlyVuln, setOnlyVuln] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) => (source === "all" ? true : r.source === source))
      .filter((r) => (onlyVuln ? r.severity !== "info" : true))
      .filter((r) =>
        needle === ""
          ? true
          : r.name.toLowerCase().includes(needle) ||
            r.location.toLowerCase().includes(needle) ||
            r.primitive.toLowerCase().includes(needle),
      )
      .sort((a, b) => compareSeverity(a.severity, b.severity) || a.name.localeCompare(b.name));
  }, [rows, q, source, onlyVuln]);

  const summary = useMemo(() => {
    const total = rows.length;
    const vulnerable = rows.filter((r) => r.severity !== "info").length;
    const critical = rows.filter((r) => r.severity === "critical").length;
    const safe = rows.filter((r) => r.threat === "quantum-safe").length;
    return { total, vulnerable, critical, safe };
  }, [rows]);

  return (
    <div>
      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-line divide-x divide-line mb-6">
        <Stat label="Total assets" value={summary.total} />
        <Stat label="Vulnerable" value={summary.vulnerable} color="var(--crit)" />
        <Stat label="Critical" value={summary.critical} color="var(--crit)" />
        <Stat label="Quantum-safe" value={summary.safe} color="var(--low)" />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative flex-1 min-w-[220px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search assets, paths, primitives…"
            className="input pl-9 text-sm"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line p-1">
          <SegBtn active={source === "all"} onClick={() => setSource("all")} label="All sources" />
          {SOURCES.map((s) => (
            <SegBtn
              key={s}
              active={source === s}
              onClick={() => setSource(s)}
              label={sourceMeta[s as keyof typeof sourceMeta].label}
            />
          ))}
        </div>

        <button
          onClick={() => setOnlyVuln((v) => !v)}
          className={clsx(
            "rounded-[3px] border px-3 py-2 text-xs transition-colors",
            onlyVuln
              ? "border-[rgba(192,31,31,0.4)] bg-[rgba(192,31,31,0.07)] text-crit"
              : "border-line-strong text-dim hover:text-ink",
          )}
        >
          Vulnerable only
        </button>
      </div>

      <p className="font-mono text-xs text-faint mb-3">
        {filtered.length} of {rows.length} assets
      </p>

      {/* Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-faint">
                <Th>Severity</Th>
                <Th>Asset</Th>
                <Th>Primitive</Th>
                <Th>Parameters</Th>
                <Th>Source</Th>
                <Th>Lifetime</Th>
                <Th>Location</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-line hover:bg-[rgba(22,20,13,0.03)] transition-colors"
                >
                  <td className="px-4 py-3">
                    <SeverityBadge severity={r.severity} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-ink">{r.name}</span>
                    {r.recommendation && (
                      <span className="block text-[11px] text-faint mt-0.5 max-w-md truncate">
                        → {r.recommendation}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-dim">{prettyPrimitive(r.primitive)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-dim">
                    {r.keySize ? `${r.keySize}-bit` : r.curve ? r.curve : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <SourceTag source={r.source} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="font-mono text-[10.5px] uppercase tracking-wide"
                      style={{ color: lifetimeColor[r.dataLifetime] ?? "var(--info)" }}
                    >
                      {r.dataLifetime}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-faint max-w-[260px] truncate">
                    {r.line ? `${r.location}:${r.line}` : r.location}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-dim">
                    No assets match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="px-5 py-4">
      <p className="eyebrow">{label}</p>
      <p
        className="font-display text-2xl mt-1.5 tabular-nums leading-none"
        style={{ color: color ?? "var(--text)" }}
      >
        {value}
      </p>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-wider">
      {children}
    </th>
  );
}

function SegBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "rounded-[2px] px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap",
        active ? "bg-[rgba(28,43,214,0.1)] text-brand" : "text-dim hover:text-ink",
      )}
    >
      {label}
    </button>
  );
}

function prettyPrimitive(p: string) {
  return p.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
