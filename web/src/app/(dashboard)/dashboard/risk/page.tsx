import { getSession } from "@/lib/auth";
import { getAssets } from "@/lib/queries";
import { Mosaic, type Tile } from "@/components/mosaic";
import { Empty } from "@/components/ui";

export default async function RiskPage() {
  const session = (await getSession())!;
  const rows = await getAssets(session.userId);

  const tiles: Tile[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    severity: r.severity,
    threat: r.quantumThreat,
    source: r.source,
    location: r.location,
    line: r.line,
    primitive: r.primitive,
    recommendation: r.recommendation,
    vulnerable: r.quantumVulnerable,
  }));

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-1.5">Risk mosaic</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          Every asset, one tile
        </h1>
        <p className="text-dim mt-1.5 text-sm max-w-2xl">
          Each tile is a discovered cryptographic asset, coloured by its quantum severity.
          Filled tiles are quantum-vulnerable. Hover to inspect; filter by severity to focus
          your migration.
        </p>
      </header>

      {tiles.length === 0 ? (
        <Empty
          title="Nothing to map yet"
          hint="Ingest a CBOM to populate the mosaic. Head to the Scans page for the command."
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-x-8 gap-y-2 border-y border-line py-3 mb-7">
            {[
              { c: "var(--crit)", l: "Shor-broken", d: "public-key — fully broken" },
              { c: "var(--high)", l: "Grover-weakened", d: "symmetric — halved or legacy" },
              { c: "var(--low)", l: "Quantum-safe", d: "no known attack" },
            ].map((x) => (
              <span key={x.l} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5" style={{ background: x.c }} />
                <span className="text-ink font-medium">{x.l}</span>
                <span className="text-faint">{x.d}</span>
              </span>
            ))}
          </div>
          <Mosaic tiles={tiles} />
        </>
      )}
    </div>
  );
}
