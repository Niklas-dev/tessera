export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
      style={{ display: "block" }}
    >
      {/* Tessellated tile — a hexagon split into triangles (the "tessera"). */}
      <path
        d="M24 3 L42 13.5 V34.5 L24 45 L6 34.5 V13.5 Z"
        stroke="var(--text)"
        strokeWidth="1.7"
        fill="none"
      />
      <path
        d="M24 3 V24 M42 13.5 L24 24 M42 34.5 L24 24 M24 45 V24 M6 34.5 L24 24 M6 13.5 L24 24"
        stroke="var(--text)"
        strokeWidth="1"
        strokeOpacity="0.45"
      />
      <circle cx="24" cy="24" r="2.6" fill="var(--brand)" />
    </svg>
  );
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <Mark size={size} />
      <span
        className="font-display font-medium tracking-tight text-ink"
        style={{ fontSize: size * 0.72 }}
      >
        Tessera
      </span>
    </div>
  );
}
