import "server-only";
import { db } from "@/db";
import { assets, scans, users } from "@/db/schema";
import type { AssetRow, ScanRow } from "@/db/schema";
import { eq, desc, and, asc } from "drizzle-orm";
import { compareSeverity, SEVERITY_ORDER } from "./risk";
import type { Severity } from "./cbom";

export async function getAssets(userId: string): Promise<AssetRow[]> {
  const rows = await db.select().from(assets).where(eq(assets.userId, userId));
  return rows.sort(
    (a, b) => compareSeverity(a.severity, b.severity) || a.name.localeCompare(b.name),
  );
}

export async function getScans(userId: string): Promise<ScanRow[]> {
  return db
    .select()
    .from(scans)
    .where(eq(scans.userId, userId))
    .orderBy(desc(scans.createdAt));
}

export async function getUserByApiToken(token: string) {
  const [row] = await db.select().from(users).where(eq(users.apiToken, token)).limit(1);
  return row ?? null;
}

export async function getScanById(userId: string, scanId: string): Promise<ScanRow | null> {
  const [row] = await db
    .select()
    .from(scans)
    .where(and(eq(scans.id, scanId), eq(scans.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function getScanAssets(userId: string, scanId: string): Promise<AssetRow[]> {
  const rows = await db
    .select()
    .from(assets)
    .where(and(eq(assets.scanId, scanId), eq(assets.userId, userId)));
  return rows.sort(
    (a, b) => compareSeverity(a.severity, b.severity) || a.name.localeCompare(b.name),
  );
}

export async function getComplianceTrend(
  userId: string,
): Promise<{ score: number; at: Date; target: string }[]> {
  const rows = await db
    .select({ score: scans.complianceScore, at: scans.createdAt, target: scans.target })
    .from(scans)
    .where(eq(scans.userId, userId))
    .orderBy(asc(scans.createdAt));
  return rows;
}

export interface Stats {
  total: number;
  vulnerable: number;
  safe: number;
  complianceScore: number;
  bySeverity: Record<Severity, number>;
  bySource: Record<string, number>;
  byPrimitive: { primitive: string; total: number; vulnerable: number }[];
  recommendations: { recommendation: string; count: number; severity: string }[];
}

export function computeStats(rows: AssetRow[]): Stats {
  const total = rows.length;
  const vulnerable = rows.filter((r) => r.quantumVulnerable).length;
  const safe = rows.filter((r) => r.quantumThreat === "quantum-safe").length;

  const bySeverity = Object.fromEntries(
    SEVERITY_ORDER.map((s) => [s, 0]),
  ) as Record<Severity, number>;
  for (const r of rows) {
    if (r.severity in bySeverity) bySeverity[r.severity as Severity]++;
  }

  const bySource: Record<string, number> = {};
  for (const r of rows) bySource[r.source] = (bySource[r.source] ?? 0) + 1;

  const primMap = new Map<string, { total: number; vulnerable: number }>();
  for (const r of rows) {
    const e = primMap.get(r.primitive) ?? { total: 0, vulnerable: 0 };
    e.total++;
    if (r.quantumVulnerable) e.vulnerable++;
    primMap.set(r.primitive, e);
  }
  const byPrimitive = [...primMap.entries()]
    .map(([primitive, v]) => ({ primitive, ...v }))
    .sort((a, b) => b.vulnerable - a.vulnerable || b.total - a.total);

  const recMap = new Map<string, { count: number; severity: string }>();
  for (const r of rows) {
    if (!r.recommendation || !r.quantumVulnerable) continue;
    const e = recMap.get(r.recommendation) ?? { count: 0, severity: r.severity };
    e.count++;
    if (compareSeverity(r.severity, e.severity) < 0) e.severity = r.severity;
    recMap.set(r.recommendation, e);
  }
  const recommendations = [...recMap.entries()]
    .map(([recommendation, v]) => ({ recommendation, ...v }))
    .sort((a, b) => compareSeverity(a.severity, b.severity) || b.count - a.count);

  return {
    total,
    vulnerable,
    safe,
    complianceScore: total === 0 ? 100 : Math.round((safe / total) * 1000) / 10,
    bySeverity,
    bySource,
    byPrimitive,
    recommendations,
  };
}
