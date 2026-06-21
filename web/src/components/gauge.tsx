"use client";

import { useEffect, useState } from "react";
import { readinessBand } from "@/lib/risk";

const toneColor: Record<string, string> = {
  crit: "var(--crit)",
  high: "var(--high)",
  med: "var(--med)",
  brand: "var(--brand)",
};

export function Gauge({ score, size = 188 }: { score: number; size?: number }) {
  const [progress, setProgress] = useState(0);
  const band = readinessBand(score);
  const color = toneColor[band.tone];

  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const arc = 0.75;
  const offset = c * (1 - arc * (progress / 100));

  useEffect(() => {
    const t = setTimeout(() => setProgress(score), 120);
    return () => clearTimeout(t);
  }, [score]);

  const displayed = Math.round(progress * 10) / 10;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-[225deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(22,20,13,0.1)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * arc} ${c}`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)",
            filter: `drop-shadow(0 0 8px color-mix(in srgb, ${color} 50%, transparent))`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-semibold tracking-tight" style={{ color }}>
          {displayed}
          <span className="text-xl text-dim">%</span>
        </span>
        <span className="eyebrow mt-1">Quantum-safe</span>
        <span
          className="mt-2 text-xs font-medium font-mono uppercase tracking-wide"
          style={{ color }}
        >
          {band.label}
        </span>
      </div>
    </div>
  );
}
