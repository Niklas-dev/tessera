import { getSession } from "@/lib/auth";
import { db } from "@/db";
import { users, scans } from "@/db/schema";
import { eq, count } from "drizzle-orm";
import { Panel, SectionTitle } from "@/components/ui";
import { ApiToken, PushCommand } from "@/components/scan-tools";
import { rotateToken } from "./actions";

export default async function SettingsPage() {
  const session = (await getSession())!;
  const [[user], [scanCount]] = await Promise.all([
    db.select().from(users).where(eq(users.id, session.userId)).limit(1),
    db.select({ n: count() }).from(scans).where(eq(scans.userId, session.userId)),
  ]);

  return (
    <div className="max-w-3xl">
      <header className="mb-8">
        <p className="eyebrow mb-1.5">Settings</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          Workspace &amp; access
        </h1>
        <p className="text-dim mt-1.5 text-sm">Manage your account and scanner credentials.</p>
      </header>

      <div className="space-y-6">
        <Panel>
          <SectionTitle eyebrow="Account" title="Profile" />
          <dl className="grid sm:grid-cols-3 gap-4 text-sm">
            <Field label="Email" value={user?.email ?? "—"} />
            <Field label="Scans ingested" value={String(scanCount?.n ?? 0)} />
            <Field
              label="Member since"
              value={user ? new Date(user.createdAt).toLocaleDateString() : "—"}
            />
          </dl>
        </Panel>

        <Panel>
          <SectionTitle eyebrow="Credentials" title="Scanner API token" hint="Bearer auth" />
          <p className="text-sm text-dim mb-4">
            Use this token with <code className="font-mono text-faint">--push</code> to stream CBOMs
            into this workspace. Treat it like a password.
          </p>
          <ApiToken token={user?.apiToken ?? ""} />

          <div className="mt-5 flex items-center justify-between rounded-[4px] border border-[rgba(191,90,18,0.3)] bg-[rgba(191,90,18,0.05)] p-4">
            <div>
              <p className="text-sm text-ink">Rotate token</p>
              <p className="text-xs text-dim mt-0.5">
                Invalidates the current token immediately. Update your CI secrets afterwards.
              </p>
            </div>
            <form action={rotateToken}>
              <button
                type="submit"
                className="rounded-[3px] border px-3 py-2 text-xs text-high hover:bg-[rgba(191,90,18,0.08)] transition-colors whitespace-nowrap"
                style={{ borderColor: "rgba(191,90,18,0.4)" }}
              >
                Rotate now
              </button>
            </form>
          </div>

          <div className="mt-6">
            <p className="eyebrow mb-2">Push command</p>
            <PushCommand token={user?.apiToken ?? ""} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="eyebrow mb-1">{label}</dt>
      <dd className="text-ink font-mono text-sm break-all">{value}</dd>
    </div>
  );
}
