import { Wordmark } from "@/components/brand";

const TILES = [
  "crit", "high", "info", "med", "info", "low", "info", "high",
  "info", "brand", "info", "crit", "low", "info", "high", "info",
  "med", "info", "high", "info", "info", "crit", "info", "low",
];
const tileColor: Record<string, string> = {
  crit: "var(--crit)",
  high: "var(--high)",
  med: "var(--med)",
  low: "var(--low)",
  info: "rgba(22,20,13,0.07)",
  brand: "var(--brand)",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand aside */}
      <aside className="relative hidden lg:flex flex-col justify-between border-r border-line p-12 bg-[var(--panel)]">
        <Wordmark size={30} />

        <div className="max-w-md">
          <p className="eyebrow mb-5">Cryptographic Posture Management</p>
          <h1 className="font-display text-[3rem] leading-[1.0] tracking-tight text-ink">
            See your cryptography.
            <br />
            <span className="italic text-brand">Beat Q-Day.</span>
          </h1>
          <p className="mt-5 text-dim leading-relaxed">
            Discover every cryptographic asset across code, certificates, and TLS — score its
            exposure to Harvest-Now-Decrypt-Later, and migrate before quantum breaks it.
          </p>

          <div className="mt-10 grid grid-cols-8 gap-1.5 w-[252px]">
            {TILES.map((t, i) => (
              <div
                key={i}
                className="hex aspect-square animate-fade-in"
                style={{ background: tileColor[t], animationDelay: `${i * 40}ms` }}
              />
            ))}
          </div>
        </div>

        <p className="font-mono text-xs text-faint">
          Aligned to NIST FIPS 203/204/205 · NSA CNSA 2.0
        </p>
      </aside>

      {/* Form area */}
      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm animate-fade-up">{children}</div>
      </main>
    </div>
  );
}
