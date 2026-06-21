import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getScans } from "@/lib/queries";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Panel, SectionTitle, SourceTag } from "@/components/ui";
import { ApiToken, PushCommand, ScanUploader } from "@/components/scan-tools";

export default async function ScansPage() {
  const session = (await getSession())!;
  const [scans, [user]] = await Promise.all([
    getScans(session.userId),
    db.select().from(users).where(eq(users.id, session.userId)).limit(1),
  ]);

  return (
    <div>
      <header className="mb-8">
        <p className="eyebrow mb-1.5">Scans</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          Ingest cryptographic inventory
        </h1>
        <p className="text-dim mt-1.5 text-sm">
          Push CBOMs from the Tessera scanner with your API token, or upload a file directly.
        </p>
      </header>

      <div className="grid lg:grid-cols-2 gap-6">
        <Panel>
          <SectionTitle eyebrow="From the CLI" title="Push a scan" />
          <p className="text-sm text-dim mb-4">
            Run the scanner against any repository, certificate store, or TLS endpoint and stream
            the results straight into this workspace.
          </p>
          <PushCommand token={user?.apiToken ?? ""} />
          <div className="mt-5">
            <p className="eyebrow mb-2">Your API token</p>
            <ApiToken token={user?.apiToken ?? ""} />
          </div>
        </Panel>

        <Panel>
          <SectionTitle eyebrow="Manual" title="Upload a CBOM" />
          <ScanUploader />
          <p className="text-xs text-faint mt-4 font-mono">
            tessera scan all . --out cbom.json
          </p>
        </Panel>
      </div>

      <Panel className="mt-6">
        <SectionTitle eyebrow="History" title="Ingested scans" hint={`${scans.length} total`} />
        {scans.length === 0 ? (
          <p className="text-sm text-dim py-6 text-center">No scans yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-faint">
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">Target</th>
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">Source</th>
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">Assets</th>
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">Vulnerable</th>
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">Safe&nbsp;%</th>
                  <th className="px-3 py-2 font-mono text-[11px] uppercase tracking-wider">When</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => (
                  <tr
                    key={s.id}
                    className="border-t border-line hover:bg-[rgba(22,20,13,0.03)] transition-colors"
                  >
                    <td className="px-3 py-3 font-mono text-xs max-w-[260px] truncate">
                      <Link href={`/dashboard/scans/${s.id}`} className="text-ink hover:text-brand">
                        {s.target}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <SourceTag source={s.target.split(":")[0]} />
                    </td>
                    <td className="px-3 py-3 font-mono text-dim">{s.totalAssets}</td>
                    <td className="px-3 py-3 font-mono text-crit">{s.quantumVulnerable}</td>
                    <td className="px-3 py-3 font-mono text-brand">{s.complianceScore.toFixed(1)}</td>
                    <td className="px-3 py-3 font-mono text-xs text-faint">
                      <Link href={`/dashboard/scans/${s.id}`} className="hover:text-dim">
                        {new Date(s.createdAt).toLocaleString()} →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
