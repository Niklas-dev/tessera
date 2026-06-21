import { getSession } from "@/lib/auth";
import { getAssets, getScans, computeStats } from "@/lib/queries";
import { Gauge } from "@/components/gauge";
import { Sparkline } from "@/components/sparkline";
import { Panel, StatCard, SectionTitle, MeterBar, Empty, SourceTag } from "@/components/ui";
import { severityMeta, SEVERITY_ORDER } from "@/lib/risk";
import type { Severity } from "@/lib/cbom";
import Link from "next/link";

export default async function OverviewPage() {
  const session = (await getSession())!;
  const [rows, scans] = await Promise.all([
    getAssets(session.userId),
    getScans(session.userId),
  ]);
  const stats = computeStats(rows);

  const SURFACES = [
    { key: "source-code", label: "Source code" },
    { key: "certificate", label: "Certificates" },
    { key: "tls-endpoint", label: "TLS endpoints" },
  ];
  const coverage = SURFACES.map((s) => ({
    ...s,
    total: rows.filter((r) => r.source === s.key).length,
    vuln: rows.filter((r) => r.source === s.key && r.quantumVulnerable).length,
  }));

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-1.5">Posture overview</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          Cryptographic posture
        </h1>
        <p className="text-dim mt-1.5 text-sm">
          {stats.total > 0
            ? `${stats.total} assets across ${scans.length} scan${scans.length === 1 ? "" : "s"} · last ingest ${scans[0] ? timeAgo(scans[0].createdAt) : "—"}`
            : "No cryptography ingested yet."}
        </p>
      </header>

      {stats.total === 0 ? (
        <Empty
          title="Run your first scan"
          hint="Use the Tessera scanner to discover cryptography, then push the CBOM here. See the Scans page for the exact command, or upload a cbom.json directly."
        />
      ) : (
        <div className="space-y-6">
          {/* Hero row */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Panel className="lg:col-span-1 flex flex-col items-center justify-center">
              <Gauge score={stats.complianceScore} />
              <p className="text-xs text-dim mt-4 text-center max-w-[15rem]">
                Share of assets with no known practical quantum attack (CNSA 2.0 target: 100%).
              </p>
            </Panel>

            <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 content-start">
              <StatCard label="Total assets" value={stats.total} sub="Discovered cryptography" delay={40} />
              <StatCard
                label="Quantum-vulnerable"
                value={stats.vulnerable}
                accent="var(--crit)"
                sub={`${pct(stats.vulnerable, stats.total)}% of inventory`}
                delay={90}
              />
              <StatCard
                label="Critical"
                value={stats.bySeverity.critical}
                accent="var(--crit)"
                sub="Long-lived data at HNDL risk"
                delay={140}
              />
              <StatCard
                label="Quantum-safe"
                value={stats.safe}
                accent="var(--brand)"
                sub="Already migrated"
                delay={190}
              />
            </div>
          </div>

          {/* Coverage by source */}
          <Panel>
            <SectionTitle eyebrow="Coverage" title="Discovery by source" hint="vulnerable / total" />
            <div className="grid sm:grid-cols-3 gap-px bg-line border border-line">
              {coverage.map((c) => (
                <div key={c.key} className="bg-panel-2 p-4">
                  <div className="flex items-baseline justify-between">
                    <SourceTag source={c.key} />
                    <span className="font-mono text-xs text-faint">
                      <span className="text-crit">{c.vuln}</span>/{c.total}
                    </span>
                  </div>
                  <div className="mt-3">
                    <MeterBar value={c.vuln} max={c.total || 1} color="var(--crit)" />
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          {/* Trend */}
          {scans.length >= 2 && (
            <Panel>
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="eyebrow mb-1.5">Trend</p>
                  <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
                    Quantum-safe score over time
                  </h2>
                  <p className="text-xs text-dim mt-1">Across {scans.length} ingested scans</p>
                </div>
                <Sparkline values={scans.slice().reverse().map((s) => s.complianceScore)} width={260} height={64} />
              </div>
            </Panel>
          )}

          {/* Severity + primitives */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Panel>
              <SectionTitle eyebrow="Exposure" title="Severity distribution" />
              <div className="space-y-3.5">
                {SEVERITY_ORDER.map((sev) => {
                  const n = stats.bySeverity[sev as Severity];
                  const m = severityMeta[sev as Severity];
                  return (
                    <div key={sev} className="flex items-center gap-4">
                      <span className="w-16 text-xs font-mono uppercase" style={{ color: m.text }}>
                        {m.label}
                      </span>
                      <div className="flex-1">
                        <MeterBar value={n} max={stats.total} color={m.color} />
                      </div>
                      <span className="w-8 text-right font-mono text-sm text-dim">{n}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel>
              <SectionTitle eyebrow="Where it lives" title="By cryptographic primitive" />
              <div className="space-y-3.5">
                {stats.byPrimitive.slice(0, 6).map((p) => (
                  <div key={p.primitive} className="flex items-center gap-4">
                    <span className="w-40 truncate text-sm text-ink">{prettyPrimitive(p.primitive)}</span>
                    <div className="flex-1">
                      <MeterBar
                        value={p.vulnerable}
                        max={p.total}
                        color={p.vulnerable > 0 ? "var(--crit)" : "var(--brand)"}
                      />
                    </div>
                    <span className="w-16 text-right font-mono text-xs text-dim">
                      {p.vulnerable}/{p.total}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          {/* Recommendations */}
          {stats.recommendations.length > 0 && (
            <Panel>
              <SectionTitle
                eyebrow="Migration plan"
                title="Top remediation actions"
                hint="Ordered by severity"
              />
              <div className="divide-y divide-line">
                {stats.recommendations.slice(0, 5).map((r) => {
                  const m = severityMeta[r.severity as Severity];
                  return (
                    <div key={r.recommendation} className="flex items-start gap-4 py-3 first:pt-0">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ background: m.color }}
                      />
                      <p className="flex-1 text-sm text-ink">{r.recommendation}</p>
                      <span className="font-mono text-xs text-faint whitespace-nowrap">
                        {r.count} asset{r.count === 1 ? "" : "s"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <Link
                href="/dashboard/compliance"
                className="inline-block mt-4 text-sm text-brand hover:underline underline-offset-4"
              >
                View full compliance report →
              </Link>
            </Panel>
          )}

          {/* Recent scans */}
          {scans.length > 0 && (
            <Panel>
              <SectionTitle eyebrow="Activity" title="Recent scans" />
              <div className="divide-y divide-line">
                {scans.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex items-center gap-4 py-3 first:pt-0">
                    <SourceTag source={s.target.split(":")[0]} />
                    <span className="flex-1 truncate font-mono text-xs text-dim">{s.target}</span>
                    <span className="font-mono text-xs text-faint">{s.totalAssets} assets</span>
                    <span className="w-24 text-right font-mono text-xs text-faint">
                      {timeAgo(s.createdAt)}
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

function pct(n: number, total: number) {
  return total === 0 ? 0 : Math.round((n / total) * 100);
}
function prettyPrimitive(p: string) {
  return p.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function timeAgo(d: Date) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
