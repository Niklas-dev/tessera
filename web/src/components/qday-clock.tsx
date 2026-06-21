"use client";

import { useEffect, useState } from "react";

const DEADLINE = new Date("2030-01-01T00:00:00Z").getTime();

export function QDayClock({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now === null) {
    return <span className="font-mono text-xs text-faint">CNSA 2.0 · 2030</span>;
  }

  const diff = Math.max(0, DEADLINE - now);
  const days = Math.floor(diff / 86_400_000);
  const hrs = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  if (compact) {
    return (
      <span className="font-mono text-xs text-dim">
        <span className="text-high">{days.toLocaleString()}d</span> to CNSA 2.0
      </span>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-high opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-high" />
      </span>
      <div>
        <p className="eyebrow mb-0.5">Harvest-Now-Decrypt-Later window closing</p>
        <p className="font-mono text-sm text-ink">
          <span className="text-high">{days.toLocaleString()}</span>d{" "}
          <span className="text-dim">{String(hrs).padStart(2, "0")}:{String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}</span>{" "}
          <span className="text-faint">until the CNSA 2.0 deadline</span>
        </p>
      </div>
    </div>
  );
}
