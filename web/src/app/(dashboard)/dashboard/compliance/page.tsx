import { getSession } from "@/lib/auth";
import { getAssets, computeStats } from "@/lib/queries";
import { Gauge } from "@/components/gauge";
import { Panel, SectionTitle, Empty, SeverityBadge } from "@/components/ui";
import { readinessBand } from "@/lib/risk";

export default async function CompliancePage() {
  const session = (await getSession())!;
  const rows = await getAssets(session.userId);
  const stats = computeStats(rows);

  const shor = rows.filter((r) => r.quantumThreat === "shor-broken").length;
  const grover = rows.filter((r) => r.quantumThreat === "grover-weakened").length;
  const band = readinessBand(stats.complianceScore);

  const has = (pred: (algo: string) => boolean) =>
    rows.some((r) => r.quantumVulnerable && pred((r.algorithm ?? "").toUpperCase()));
  const controls = [
    {
      std: "FIPS 203 · ML-KEM",
      desc: "Quantum-safe key establishment",
      atRisk: has((a) => ["RSA", "ECDH", "DH", "X25519"].includes(a)),
    },
    {
      std: "FIPS 204 · ML-DSA",
      desc: "Quantum-safe digital signatures",
      atRisk: has((a) => ["RSA", "ECDSA", "DSA", "ED25519"].includes(a)),
    },
    {
      std: "FIPS 205 · SLH-DSA",
      desc: "Hash-based signature backup",
      atRisk: has((a) => ["DSA", "ECDSA"].includes(a)),
    },
    {
      std: "CNSA 2.0 · AES-256",
      desc: "Symmetric strength ≥ 256-bit",
      atRisk: has((a) => ["DES", "3DES", "RC4"].includes(a)),
    },
  ];

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-1.5">Compliance</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          Post-quantum readiness
        </h1>
        <p className="text-dim mt-1.5 text-sm">
          Progress toward the NIST PQC standards and NSA CNSA 2.0 migration mandate.
        </p>
      </header>

      {rows.length === 0 ? (
        <Empty
          title="No data to assess"
          hint="Ingest a CBOM to generate a readiness report."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-[auto_1fr] gap-6 items-center">
            <Panel className="flex justify-center">
              <Gauge score={stats.complianceScore} />
            </Panel>
            <div className="grid sm:grid-cols-3 gap-4">
              <ThreatCard
                label="Shor-broken"
                value={shor}
                color="var(--crit)"
                blurb="Public-key crypto fully broken by a quantum computer."
              />
              <ThreatCard
                label="Grover-weakened"
                value={grover}
                color="var(--high)"
                blurb="Halved strength, or already broken classically."
              />
              <ThreatCard
                label="Quantum-safe"
                value={stats.safe}
                color="var(--brand)"
                blurb="No known practical quantum attack."
              />
            </div>
          </div>

          <Panel>
            <SectionTitle
              eyebrow={`Status · ${band.label}`}
              title="Standards alignment"
              hint="Per migration target"
            />
            <div className="grid sm:grid-cols-2 gap-3">
              {controls.map((c) => (
                <div
                  key={c.std}
                  className="flex items-center gap-3 rounded-xl border border-line p-4"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      c.atRisk ? "bg-[rgba(192,31,31,0.1)]" : "bg-[rgba(28,43,214,0.1)]"
                    }`}
                  >
                    {c.atRisk ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--crit)" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M12 8v5M12 16.5v.5" />
                        <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-sm text-ink">{c.std}</p>
                    <p className="text-xs text-dim truncate">{c.desc}</p>
                  </div>
                  <span
                    className="ml-auto font-mono text-[11px] uppercase tracking-wide"
                    style={{ color: c.atRisk ? "var(--crit)" : "var(--brand)" }}
                  >
                    {c.atRisk ? "At risk" : "Clear"}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <SectionTitle eyebrow="Roadmap" title="The migration timeline" hint="NIST · CNSA 2.0" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-line border border-line">
              {[
                { year: "2024", t: "PQC standardized", d: "FIPS 203/204/205 published", tone: "var(--low)" },
                { year: "Today", t: "Harvest underway", d: "Traffic recorded for later", tone: "var(--crit)" },
                { year: "2030", t: "CNSA 2.0", d: "PQC mandated", tone: "var(--high)" },
                { year: "2035", t: "Deprecation", d: "Classical PKC retired", tone: "var(--text-faint)" },
              ].map((e) => (
                <div key={e.year} className="bg-panel-2 p-4 relative">
                  <span className="absolute top-0 left-0 h-[3px] w-full" style={{ background: e.tone }} />
                  <p className="font-mono text-xs mt-1.5" style={{ color: e.tone }}>{e.year}</p>
                  <h4 className="font-display text-base text-ink mt-2">{e.t}</h4>
                  <p className="text-xs text-dim mt-1">{e.d}</p>
                </div>
              ))}
            </div>
          </Panel>

          {stats.recommendations.length > 0 && (
            <Panel>
              <SectionTitle eyebrow="Remediation" title="Migration backlog" hint="Ordered by severity" />
              <div className="divide-y divide-line">
                {stats.recommendations.map((r) => (
                  <div key={r.recommendation} className="flex items-center gap-4 py-3.5 first:pt-0">
                    <SeverityBadge severity={r.severity} />
                    <p className="flex-1 text-sm text-ink">{r.recommendation}</p>
                    <span className="font-mono text-xs text-faint whitespace-nowrap">
                      {r.count} asset{r.count === 1 ? "" : "s"}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}

function ThreatCard({
  label,
  value,
  color,
  blurb,
}: {
  label: string;
  value: number;
  color: string;
  blurb: string;
}) {
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        <p className="eyebrow">{label}</p>
      </div>
      <p className="font-display text-3xl font-semibold mt-2" style={{ color }}>
        {value}
      </p>
      <p className="text-xs text-dim mt-1.5 leading-snug">{blurb}</p>
    </div>
  );
}
