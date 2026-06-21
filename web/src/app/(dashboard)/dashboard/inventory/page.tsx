import { getSession } from "@/lib/auth";
import { getAssets } from "@/lib/queries";
import { InventoryTable, type InvRow } from "@/components/inventory-table";
import { ExportButton, type ExportRow } from "@/components/export-button";
import { Empty } from "@/components/ui";

export default async function InventoryPage() {
  const session = (await getSession())!;
  const rows = await getAssets(session.userId);

  const data: InvRow[] = rows.map((r) => ({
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
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1.5">Inventory</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Cryptographic Bill of Materials
          </h1>
          <p className="text-dim mt-1.5 text-sm">
            Every cryptographic asset Tessera has discovered, with its quantum exposure and
            recommended migration.
          </p>
        </div>
        {data.length > 0 && <ExportButton rows={exportRows} />}
      </header>

      {data.length === 0 ? (
        <Empty
          title="Your CBOM is empty"
          hint="Ingest a scan to populate the inventory. See the Scans page for the command."
        />
      ) : (
        <InventoryTable rows={data} />
      )}
    </div>
  );
}
