import Ajv, { type ValidateFunction } from "ajv";
import addFormats from "ajv-formats";
import fs from "node:fs";
import path from "node:path";

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type QuantumThreat =
  | "shor-broken"
  | "grover-weakened"
  | "quantum-safe"
  | "unknown";
export type SourceKind = "source-code" | "certificate" | "tls-endpoint";

export interface CbomEvidence {
  location: string;
  line?: number | null;
  snippet?: string | null;
  detail?: string | null;
}

export interface CbomAsset {
  id: string;
  name: string;
  assetType: string;
  primitive: string;
  algorithm?: string | null;
  keySize?: number | null;
  curve?: string | null;
  quantumVulnerable: boolean;
  quantumThreat: QuantumThreat;
  severity: Severity;
  dataLifetime: string;
  recommendation?: string | null;
  source: SourceKind;
  evidence: CbomEvidence;
}

export interface Cbom {
  bomFormat: string;
  specVersion: string;
  metadata: {
    generatedAt: string;
    tool: { name: string; version: string };
    target: string;
  };
  assets: CbomAsset[];
  summary?: {
    totalAssets?: number;
    quantumVulnerable?: number;
    bySeverity?: Record<string, number>;
    complianceScore?: number;
  };
}

let _validate: ValidateFunction | null = null;

function loadValidator(): ValidateFunction {
  if (_validate) return _validate;
  const candidates = [
    path.join(process.cwd(), "..", "shared", "cbom-schema.json"),
    path.join(process.cwd(), "shared", "cbom-schema.json"),
  ];
  const schemaPath = candidates.find((p) => fs.existsSync(p)) ?? candidates[0];
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  _validate = ajv.compile(schema);
  return _validate;
}

export function validateCbom(
  data: unknown,
): { valid: true; cbom: Cbom } | { valid: false; errors: string[] } {
  const validate = loadValidator();
  const ok = validate(data);
  if (ok) return { valid: true, cbom: data as Cbom };
  const errors = (validate.errors ?? []).map(
    (e) => `${e.instancePath || "(root)"} ${e.message ?? "invalid"}`,
  );
  return { valid: false, errors };
}
