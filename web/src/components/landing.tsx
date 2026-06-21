import Link from "next/link";
import { Wordmark, Mark } from "./brand";
import { QDayClock } from "./qday-clock";

export function Landing() {
  return (
    <div className="relative min-h-screen">
      <SiteNav />
      <Hero />
      <WhyNow />
      <Surfaces />
      <RiskModel />
      <Cbom />
      <Method />
      <Audience />
      <Timeline />
      <Faq />
      <Cta />
      <SiteFooter />
    </div>
  );
}

function SiteNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-4">
        <Wordmark size={27} />
        <nav className="flex items-center gap-7 text-sm">
          <a href="#scan" className="hidden md:block text-dim hover:text-ink transition-colors">Scanning</a>
          <a href="#risk" className="hidden md:block text-dim hover:text-ink transition-colors">Risk model</a>
          <a href="#timeline" className="hidden md:block text-dim hover:text-ink transition-colors">Timeline</a>
          <Link href="/login" className="text-dim hover:text-ink transition-colors">Sign in</Link>
          <Link href="/signup" className="btn-primary text-sm">Get started</Link>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-[1180px] px-6">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-16 border-b border-line py-20">
        <div className="animate-fade-up">
          <p className="eyebrow mb-6">Cryptographic Posture Management</p>
          <h1 className="font-display text-[4rem] leading-[0.98] tracking-[-0.02em] text-ink">
            Every byte of
            <br />
            cryptography,
            <br />
            <span className="italic text-brand">accounted for.</span>
          </h1>
          <p className="mt-7 max-w-md text-[1.05rem] leading-relaxed text-dim">
            Adversaries are recording your encrypted traffic today to break it once quantum
            computers arrive. Tessera inventories all your cryptography, scores its exposure,
            and gives you the migration plan — before Q-Day.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/signup" className="btn-primary">Start scanning</Link>
            <Link href="/login" className="btn-ghost">View the Console</Link>
          </div>
          <div className="mt-12 border-t border-line pt-5">
            <QDayClock />
          </div>
        </div>
        <div className="animate-fade-up lg:pt-4" style={{ animationDelay: "120ms" }}>
          <ScanSpecimen />
        </div>
      </div>
    </section>
  );
}

function WhyNow() {
  return (
    <section className="border-b border-line">
      <div className="mx-auto grid max-w-[1180px] grid-cols-2 md:grid-cols-4 divide-x divide-line">
        <Figure value="2030" label="CNSA 2.0 deadline" />
        <Figure value="RSA · ECC" label="broken by Shor" />
        <Figure value="Harvest now" label="decrypt later" />
        <Figure value="10+ yrs" label="data exposed" tone="var(--crit)" />
      </div>
    </section>
  );
}

function Surfaces() {
  const items = [
    { n: "01", t: "Source code", d: "Pattern-matches cryptographic APIs and algorithm identifiers across 20+ languages.", tag: "{ }" },
    { n: "02", t: "Dependencies", d: "Flags third-party libraries whose purpose is quantum-vulnerable crypto, from package manifests.", tag: "pkg" },
    { n: "03", t: "Certificates", d: "Parses X.509 (PEM/DER) for public-key algorithm, key size, curve, and signature.", tag: "▦" },
    { n: "04", t: "TLS endpoints", d: "Performs a live handshake to record the negotiated cipher suite and key-exchange group.", tag: "⇄" },
  ];
  return (
    <section id="scan" className="mx-auto max-w-[1180px] px-6 py-20">
      <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-12">
        <div>
          <p className="eyebrow mb-4">What it scans</p>
          <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
            Four surfaces, one inventory.
          </h2>
          <p className="mt-5 text-dim leading-relaxed max-w-sm">
            A single open-source binary finds cryptography wherever it lives — then emits one
            Cryptographic Bill of Materials you can diff, gate, and govern.
          </p>
          <Link href="/signup" className="btn-ghost mt-7">Run your first scan</Link>
        </div>
        <div className="grid sm:grid-cols-2 border-t border-l border-line">
          {items.map((it) => (
            <div key={it.n} className="border-b border-r border-line p-7">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-brand">{it.n}</span>
                <span className="font-mono text-sm text-faint">{it.tag}</span>
              </div>
              <h3 className="font-display text-xl text-ink">{it.t}</h3>
              <p className="text-sm text-dim mt-2 leading-relaxed">{it.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RiskModel() {
  const threats = [
    {
      label: "Shor-broken",
      color: "var(--crit)",
      blurb: "Public-key crypto whose security rests on factoring or discrete-log. Fully broken by a quantum computer.",
      algos: ["RSA", "ECDSA", "ECDH", "DH", "EdDSA"],
    },
    {
      label: "Grover-weakened",
      color: "var(--high)",
      blurb: "Symmetric primitives whose effective strength is halved — or that are already broken classically.",
      algos: ["AES-128", "3DES", "SHA-1", "MD5", "RC4"],
    },
    {
      label: "Quantum-safe",
      color: "var(--low)",
      blurb: "Standardized post-quantum schemes and strong symmetric primitives with no known practical attack.",
      algos: ["ML-KEM", "ML-DSA", "SLH-DSA", "AES-256", "SHA-384"],
    },
  ];
  return (
    <section id="risk" className="border-y border-line bg-[var(--panel)]">
      <div className="mx-auto max-w-[1180px] px-6 py-20">
        <div className="max-w-xl">
          <p className="eyebrow mb-4">Risk model</p>
          <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
            Severity that reflects reality.
          </h2>
          <p className="mt-5 text-dim leading-relaxed">
            Every asset is classified against the quantum threat, then weighted by how long the
            data it protects must stay secret. Long-lived secrets protected by Shor-broken crypto
            are the assets attackers are harvesting today.
          </p>
        </div>
        <div className="mt-12 grid md:grid-cols-3 gap-px bg-line border border-line">
          {threats.map((th) => (
            <div key={th.label} className="bg-[var(--panel-2)] p-7">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="h-3 w-3" style={{ background: th.color }} />
                <h3 className="font-display text-xl text-ink">{th.label}</h3>
              </div>
              <p className="text-sm text-dim leading-relaxed min-h-[72px]">{th.blurb}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {th.algos.map((a) => (
                  <span
                    key={a}
                    className="font-mono text-[11px] px-2 py-0.5 rounded-[2px] border"
                    style={{ color: th.color, borderColor: `color-mix(in srgb, ${th.color} 30%, transparent)` }}
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cbom() {
  return (
    <section className="mx-auto max-w-[1180px] px-6 py-20 grid lg:grid-cols-2 gap-14 items-center">
      <div className="panel bg-white p-6 font-mono text-xs leading-relaxed order-2 lg:order-1">
        <p className="text-faint mb-2">cbom.json</p>
        <pre className="overflow-x-auto text-dim whitespace-pre">{`{
  "bomFormat": "Tessera-CBOM",
  "specVersion": "1.0",
  "assets": [{
    "name": "RSA-2048",
    "primitive": "public-key-encryption",
    "quantumThreat": `}<span className="text-crit">{`"shor-broken"`}</span>{`,
    "severity": `}<span className="text-crit">{`"critical"`}</span>{`,
    "recommendation":
      "Migrate to ML-KEM (FIPS 203)"
  }]
}`}</pre>
      </div>
      <div className="order-1 lg:order-2">
        <p className="eyebrow mb-4">The artifact</p>
        <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
          A Bill of Materials for cryptography.
        </h2>
        <p className="mt-5 text-dim leading-relaxed max-w-md">
          The CBOM is the crypto equivalent of an SBOM — an open, CycloneDX-aligned record of
          every cryptographic asset. Version it, diff it between scans, and gate your CI on it.
        </p>
        <ul className="mt-7 space-y-3">
          {[
            "Open JSON schema — no lock-in",
            "Exports to standard CycloneDX 1.6",
            "Quantum-risk scoring built in",
            "One contract from scanner to console",
          ].map((b) => (
            <li key={b} className="flex items-center gap-3 text-sm text-ink">
              <span className="h-1.5 w-1.5 bg-brand shrink-0" />
              {b}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Method() {
  return (
    <section id="how" className="border-y border-line bg-[var(--panel)]">
      <div className="mx-auto max-w-[1180px] px-6 py-20 grid lg:grid-cols-2 gap-14 items-center">
        <div>
          <p className="eyebrow mb-4">Method</p>
          <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink">
            Three commands to a Bill of Materials.
          </h2>
          <ol className="mt-9 divide-y divide-line border-y border-line">
            <Step n={1} title="Scan" body="Point the CLI at any repo, certificate store, or endpoint." />
            <Step n={2} title="Ingest" body="Push the CBOM to your Console, validated against an open schema." />
            <Step n={3} title="Migrate" body="Work the backlog and watch the quantum-safe score climb." />
          </ol>
        </div>
        <div className="panel p-6 font-mono text-[13px] leading-relaxed bg-white">
          <p className="text-faint"># discover, score, and gate in CI</p>
          <p className="mt-2"><span className="text-faint">$ </span><span className="text-brand">tessera</span> scan all . --push $URL</p>
          <p className="text-dim mt-1 pl-2">142 assets · 38 vulnerable · 73.2% safe</p>
          <p className="mt-4"><span className="text-faint">$ </span><span className="text-brand">tessera</span> gate . --max-critical 0</p>
          <p className="mt-1 pl-2" style={{ color: "var(--crit)" }}>✗ gate failed — 3 critical findings</p>
        </div>
      </div>
    </section>
  );
}

function Audience() {
  const roles = [
    { t: "Security architects", d: "Get a single, authoritative inventory of cryptography across every system you own — and a sequenced path to post-quantum." },
    { t: "AppSec engineers", d: "Run the scanner in CI, gate merges on new quantum-vulnerable crypto, and diff CBOMs between releases." },
    { t: "Compliance & GRC", d: "Produce auditor-ready evidence of readiness against NIST PQC and the CNSA 2.0 mandate." },
  ];
  return (
    <section className="mx-auto max-w-[1180px] px-6 py-20">
      <p className="eyebrow mb-4">Built for</p>
      <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink max-w-xl">
        One platform, three jobs to be done.
      </h2>
      <div className="mt-12 grid md:grid-cols-3 border-t border-l border-line">
        {roles.map((r, i) => (
          <div key={r.t} className="border-b border-r border-line p-7">
            <span className="font-mono text-xs text-brand">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="font-display text-xl text-ink mt-4">{r.t}</h3>
            <p className="text-sm text-dim mt-2 leading-relaxed">{r.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Timeline() {
  const events = [
    { year: "2024", t: "NIST finalizes PQC", d: "FIPS 203, 204, 205 published.", done: true },
    { year: "Today", t: "Harvest underway", d: "Encrypted traffic is being recorded now.", now: true },
    { year: "2030", t: "CNSA 2.0", d: "Quantum-resistant algorithms mandated.", },
    { year: "2035", t: "Full deprecation", d: "Classical public-key crypto retired.", },
  ];
  return (
    <section id="timeline" className="border-y border-line bg-[var(--panel)]">
      <div className="mx-auto max-w-[1180px] px-6 py-20">
        <p className="eyebrow mb-4">Why now</p>
        <h2 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink max-w-xl">
          The migration clock has already started.
        </h2>
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-px bg-line border border-line">
          {events.map((e) => (
            <div key={e.year} className="bg-[var(--panel-2)] p-6 relative">
              <span
                className="absolute top-0 left-0 h-[3px]"
                style={{ width: "100%", background: e.now ? "var(--crit)" : e.done ? "var(--low)" : "var(--line-strong)" }}
              />
              <p className="font-mono text-xs mt-2" style={{ color: e.now ? "var(--crit)" : "var(--text-faint)" }}>
                {e.year}
              </p>
              <h3 className="font-display text-lg text-ink mt-3">{e.t}</h3>
              <p className="text-xs text-dim mt-1.5 leading-relaxed">{e.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const qs = [
    { q: "What is “Harvest Now, Decrypt Later”?", a: "Adversaries record encrypted traffic today and store it until a quantum computer can break the key exchange. Any data that must stay secret for years is already at risk." },
    { q: "Do I have to migrate today?", a: "Discovery does. You can’t plan a migration you can’t see, and building a cryptographic inventory across a large estate takes time — so the inventory work starts now, ahead of the 2030 deadline." },
    { q: "What is post-quantum cryptography?", a: "A new generation of algorithms (NIST ML-KEM, ML-DSA, SLH-DSA) designed to resist attacks from both classical and quantum computers." },
    { q: "Is the scanner open source?", a: "Yes. The CLI and the CBOM schema are open. The Console adds inventory, risk, compliance reporting, and governance on top." },
  ];
  return (
    <section className="mx-auto max-w-[1180px] px-6 py-20 grid lg:grid-cols-[0.7fr_1.3fr] gap-12">
      <div>
        <p className="eyebrow mb-4">FAQ</p>
        <h2 className="font-display text-[2.4rem] leading-[1.05] tracking-tight text-ink">
          Questions, answered.
        </h2>
      </div>
      <div className="divide-y divide-line border-y border-line">
        {qs.map((item) => (
          <div key={item.q} className="py-6">
            <h3 className="font-display text-lg text-ink">{item.q}</h3>
            <p className="text-sm text-dim mt-2 leading-relaxed max-w-2xl">{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1180px] px-6 py-24 text-center">
        <div className="tick mx-auto mb-8 w-fit">
          <Mark size={40} />
        </div>
        <h2 className="font-display text-[3rem] leading-[1.02] tracking-tight text-ink max-w-2xl mx-auto">
          Know your cryptography before someone else does.
        </h2>
        <p className="mt-5 text-dim max-w-md mx-auto">
          Stand up your cryptographic inventory in minutes. Free to scan, open by design.
        </p>
        <div className="mt-9 flex justify-center gap-4">
          <Link href="/signup" className="btn-primary">Create your workspace</Link>
          <Link href="/login" className="btn-ghost">Sign in</Link>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1180px] px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
        <Wordmark size={20} />
        <p className="font-mono text-xs text-faint">
          Cryptographic Posture Management · Apache-2.0 · Aligned to NIST FIPS 203/204/205
        </p>
      </div>
    </footer>
  );
}

function ScanSpecimen() {
  const rows = [
    { c: "var(--crit)", name: "ECDH Curve25519", loc: "api.acme.com:443", sev: "CRIT" },
    { c: "var(--crit)", name: "RSA-2048", loc: "certs/api.acme.com.pem", sev: "CRIT" },
    { c: "var(--high)", name: "ECDSA P-256", loc: "auth/session.go:42", sev: "HIGH" },
    { c: "var(--low)", name: "ML-KEM-768", loc: "crypto/kem.rs:5", sev: "SAFE" },
  ];
  return (
    <div className="panel bg-white">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <span className="eyebrow">Scan report</span>
        <span className="font-mono text-xs text-faint">tessera · all</span>
      </div>
      <div className="px-5 py-5">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-display text-[3.4rem] leading-none tracking-tight text-ink tabular-nums">
              73.2<span className="text-2xl text-dim">%</span>
            </p>
            <p className="eyebrow mt-2">Quantum-safe score</p>
          </div>
          <div className="text-right font-mono text-xs text-dim leading-relaxed">
            <p><span className="text-ink">142</span> assets</p>
            <p><span style={{ color: "var(--crit)" }}>38</span> vulnerable</p>
          </div>
        </div>
        <div className="mt-5 divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <div key={r.name} className="flex items-center gap-3 py-2.5 font-mono text-xs">
              <span className="h-2 w-2 shrink-0" style={{ background: r.c }} />
              <span className="w-10 shrink-0" style={{ color: r.c }}>{r.sev}</span>
              <span className="text-ink w-36 truncate">{r.name}</span>
              <span className="text-faint truncate flex-1 text-right">{r.loc}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 font-mono text-xs" style={{ color: "var(--crit)" }}>
          ▲ 2 critical assets must migrate to post-quantum crypto.
        </p>
      </div>
    </div>
  );
}

function Figure({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="px-6 py-7 text-center">
      <p className="font-display text-2xl tracking-tight" style={{ color: tone ?? "var(--text)" }}>{value}</p>
      <p className="eyebrow mt-1.5">{label}</p>
    </div>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <li className="flex gap-5 py-4">
      <span className="font-display text-2xl text-brand tabular-nums w-6">{n}</span>
      <div>
        <p className="font-medium text-ink">{title}</p>
        <p className="text-sm text-dim mt-0.5">{body}</p>
      </div>
    </li>
  );
}
