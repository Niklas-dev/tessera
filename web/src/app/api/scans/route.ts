import { NextResponse } from "next/server";
import { db } from "@/db";
import { scans, assets } from "@/db/schema";
import { validateCbom } from "@/lib/cbom";
import { getSession } from "@/lib/auth";
import { getUserByApiToken, getScans } from "@/lib/queries";

export const runtime = "nodejs";

async function authenticate(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const user = await getUserByApiToken(auth.slice(7).trim());
    return user?.id ?? null;
  }
  const session = await getSession();
  return session?.userId ?? null;
}

export async function POST(req: Request) {
  const userId = await authenticate(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = validateCbom(body);
  if (!result.valid) {
    return NextResponse.json(
      { error: "CBOM failed schema validation", errors: result.errors.slice(0, 10) },
      { status: 422 },
    );
  }
  const cbom = result.cbom;

  const total = cbom.assets.length;
  const vulnerable = cbom.assets.filter((a) => a.quantumVulnerable).length;
  const safe = cbom.assets.filter((a) => a.quantumThreat === "quantum-safe").length;
  const complianceScore = total === 0 ? 100 : Math.round((safe / total) * 1000) / 10;

  const generatedAt = (() => {
    const d = new Date(cbom.metadata.generatedAt);
    return Number.isNaN(d.getTime()) ? null : d;
  })();

  const [scan] = await db
    .insert(scans)
    .values({
      userId,
      target: cbom.metadata.target,
      toolVersion: cbom.metadata.tool?.version ?? null,
      generatedAt,
      totalAssets: total,
      quantumVulnerable: vulnerable,
      complianceScore,
    })
    .returning();

  if (total > 0) {
    await db.insert(assets).values(
      cbom.assets.map((a) => ({
        scanId: scan.id,
        userId,
        assetKey: a.id,
        name: a.name,
        assetType: a.assetType,
        primitive: a.primitive,
        algorithm: a.algorithm ?? null,
        keySize: a.keySize ?? null,
        curve: a.curve ?? null,
        quantumVulnerable: a.quantumVulnerable,
        quantumThreat: a.quantumThreat,
        severity: a.severity,
        dataLifetime: a.dataLifetime,
        recommendation: a.recommendation ?? null,
        source: a.source,
        location: a.evidence.location,
        line: a.evidence.line ?? null,
        snippet: a.evidence.snippet ?? null,
      })),
    );
  }

  return NextResponse.json(
    { scanId: scan.id, assets: total, vulnerable, complianceScore, target: cbom.metadata.target },
    { status: 201 },
  );
}

export async function GET(req: Request) {
  const userId = await authenticate(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ scans: await getScans(userId) });
}
