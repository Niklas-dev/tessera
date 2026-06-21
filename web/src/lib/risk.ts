import type { Severity, QuantumThreat, SourceKind } from "./cbom";

export const SEVERITY_ORDER: Severity[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

export const severityMeta: Record<
  Severity,
  { label: string; color: string; text: string; rank: number }
> = {
  critical: { label: "Critical", color: "var(--crit)", text: "#a01717", rank: 0 },
  high: { label: "High", color: "var(--high)", text: "#9c4810", rank: 1 },
  medium: { label: "Medium", color: "var(--med)", text: "#7c5d00", rank: 2 },
  low: { label: "Low", color: "var(--low)", text: "#0d635c", rank: 3 },
  info: { label: "Info", color: "var(--info)", text: "#6b6557", rank: 4 },
};

export const threatMeta: Record<QuantumThreat, { label: string; blurb: string }> = {
  "shor-broken": {
    label: "Shor-broken",
    blurb: "Fully broken by Shor's algorithm on a quantum computer.",
  },
  "grover-weakened": {
    label: "Grover-weakened",
    blurb: "Effective strength halved by Grover's algorithm, or already broken.",
  },
  "quantum-safe": {
    label: "Quantum-safe",
    blurb: "No known practical quantum attack.",
  },
  unknown: { label: "Unknown", blurb: "Could not be classified." },
};

export const sourceMeta: Record<SourceKind, { label: string; icon: string }> = {
  "source-code": { label: "Source code", icon: "{ }" },
  certificate: { label: "Certificate", icon: "▦" },
  "tls-endpoint": { label: "TLS endpoint", icon: "⇄" },
};

export function severityColor(sev: string): string {
  return severityMeta[sev as Severity]?.color ?? "var(--info)";
}

export function compareSeverity(a: string, b: string): number {
  return (
    (severityMeta[a as Severity]?.rank ?? 9) -
    (severityMeta[b as Severity]?.rank ?? 9)
  );
}

export function readinessBand(score: number): {
  label: string;
  tone: "crit" | "high" | "med" | "brand";
} {
  if (score >= 90) return { label: "Quantum-ready", tone: "brand" };
  if (score >= 60) return { label: "In migration", tone: "med" };
  if (score >= 30) return { label: "Exposed", tone: "high" };
  return { label: "Critically exposed", tone: "crit" };
}
