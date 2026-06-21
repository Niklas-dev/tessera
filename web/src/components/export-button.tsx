"use client";

export interface ExportRow {
  name: string;
  severity: string;
  primitive: string;
  threat: string;
  algorithm: string | null;
  keySize: number | null;
  curve: string | null;
  source: string;
  location: string;
  line: number | null;
  recommendation: string | null;
}

const COLUMNS: (keyof ExportRow)[] = [
  "name",
  "severity",
  "primitive",
  "threat",
  "algorithm",
  "keySize",
  "curve",
  "source",
  "location",
  "line",
  "recommendation",
];

function toCsv(rows: ExportRow[]): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = COLUMNS.join(",");
  const body = rows.map((r) => COLUMNS.map((c) => esc(r[c])).join(",")).join("\n");
  return `${header}\n${body}`;
}

export function ExportButton({ rows, filename = "tessera-cbom.csv" }: { rows: ExportRow[]; filename?: string }) {
  const download = () => {
    const blob = new Blob([toCsv(rows)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={download}
      className="inline-flex items-center gap-2 rounded-[3px] border border-line-strong px-3 py-2 text-xs text-dim hover:text-ink hover:border-ink transition-colors"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
      </svg>
      Export CSV
    </button>
  );
}
