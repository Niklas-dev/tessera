import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getScanById, getScanAssets, computeStats } from "@/lib/queries";
import { InventoryTable, type InvRow } from "@/components/inventory-table";
import { ExportButton, type ExportRow } from "@/components/export-button";
import { Gauge } from "@/components/gauge";
import { StatCard, SourceTag, Panel, SectionTitle } from "@/components/ui";
import { severityMeta } from "@/lib/risk";
import type { Severity } from "@/lib/cbom";

export default async function ScanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = (await getSession())!;
  const scan = await getScanById(session.userId, id);
  if (!scan) notFound();

  const rows = await getScanAssets(session.userId, id);
  const stats = computeStats(rows);

  const invRows: InvRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    severity: r.severity,
    primitive: r.primitive,
    threat: r.quantumThreat,
    keySize: r.keySize,
    curve: r.curve,
    source: r.source,
    location: r.location,
    line: r.line,
    dataLifetime: r.dataLifetime,
    recommendation: r.recommendation,
  }));

  const exportRows: ExportRow[] = rows.map((r) => ({
    name: r.name,
    severity: r.severity,
    primitive: r.primitive,
    threat: r.quantumThreat,
    algorithm: r.algorithm,
    keySize: r.keySize,
    curve: r.curve,
    source: r.source,
    location: r.location,
    line: r.line,
    recommendation: r.recommendation,
  }));

  return (
    <div>
      <Link href="/dashboard/scans" className="text-sm text-dim hover:text-ink transition-colors">
        ← All scans
      </Link>
      <header className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2">
            <SourceTag source={scan.target.split(":")[0]} />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink break-all">
            {scan.target}
          </h1>
          <p className="text-dim mt-1.5 text-sm font-mono">
            tessera v{scan.toolVersion ?? "—"} · ingested {new Date(scan.createdAt).toLocaleString()}
          </p>
        </div>
        <ExportButton rows={exportRows} filename={`tessera-${id.slice(0, 8)}.csv`} />
      </header>

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <StatCard label="Assets" value={stats.total} />
        <StatCard label="Vulnerable" value={stats.vulnerable} accent="var(--crit)" />
        <StatCard label="Critical" value={stats.bySeverity.critical} accent="var(--crit)" />
        <StatCard label="Quantum-safe" value={`${stats.complianceScore}%`} accent="var(--low)" />
      </div>

      <div className="grid lg:grid-cols-[auto_1fr] gap-6 mb-8">
        <Panel className="flex items-center justify-center">
          <Gauge score={stats.complianceScore} size={156} />
        </Panel>
        <Panel>
          <SectionTitle eyebrow="Migration" title="Recommended actions" hint="for this scan" />
          {stats.recommendations.length === 0 ? (
            <p className="text-sm text-dim">No migration needed — this scan is quantum-safe.</p>
          ) : (
            <div className="divide-y divide-line">
              {stats.recommendations.slice(0, 5).map((r) => (
                <div key={r.recommendation} className="flex items-start gap-4 py-3 first:pt-0">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0"
                    style={{ background: severityMeta[r.severity as Severity]?.color ?? "var(--info)" }}
                  />
                  <p className="flex-1 text-sm text-ink">{r.recommendation}</p>
                  <span className="font-mono text-xs text-faint whitespace-nowrap">
                    {r.count} asset{r.count === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <InventoryTable rows={invRows} />
    </div>
  );
}
