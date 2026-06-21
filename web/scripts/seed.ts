/**
 * Seed the Tessera Console with a demo workspace and a realistic CBOM so every
 * view renders immediately. Idempotent: re-running replaces the demo data.
 *
 *   npm run db:seed
 *
 * Login:  demo@tessera.dev  /  tessera-demo-2026
 */
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index";
import { users, scans, assets } from "../src/db/schema";

try {
  // Node 22+ — load .env if present, otherwise the default localhost URL is used.
  (process as NodeJS.Process & { loadEnvFile?: (p?: string) => void }).loadEnvFile?.(".env");
} catch {
  /* no .env — fall back to default DATABASE_URL */
}

const DEMO_EMAIL = "demo@tessera.dev";
const DEMO_PASSWORD = "tessera-demo-2026";

type Seed = Omit<typeof assets.$inferInsert, "scanId" | "userId">;

const A = (s: Seed): Seed => s;

const sourceAssets: Seed[] = [
  A({ assetKey: "s1", name: "RSA-1024", assetType: "algorithm", primitive: "public-key-encryption", algorithm: "RSA", keySize: 1024, quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "unknown", recommendation: "Migrate signatures to ML-DSA (FIPS 204) and key transport to ML-KEM (FIPS 203).", source: "source-code", location: "payment-service/payments.py", line: 8, snippet: "rsa.generate_private_key(key_size=1024)" }),
  A({ assetKey: "s2", name: "MD5", assetType: "algorithm", primitive: "hash", algorithm: "MD5", quantumVulnerable: true, quantumThreat: "grover-weakened", severity: "high", dataLifetime: "unknown", recommendation: "Replace MD5 with SHA-384 or SHA-3.", source: "source-code", location: "payment-service/payments.py", line: 12, snippet: "hashlib.md5(card_number)" }),
  A({ assetKey: "s3", name: "ECDSA P-256", assetType: "algorithm", primitive: "signature", algorithm: "ECDSA", curve: "P-256", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "high", dataLifetime: "unknown", recommendation: "Migrate to ML-DSA (FIPS 204) or SLH-DSA (FIPS 205).", source: "source-code", location: "payment-service/auth.js", line: 5, snippet: "createSign('SHA256') // prime256v1" }),
  A({ assetKey: "s4", name: "3DES", assetType: "algorithm", primitive: "symmetric-cipher", algorithm: "3DES", quantumVulnerable: true, quantumThreat: "grover-weakened", severity: "high", dataLifetime: "unknown", recommendation: "Replace 3DES with AES-256.", source: "source-code", location: "payment-service/legacy.go", line: 6, snippet: "CipherLegacy = \"3DES-EDE-CBC\"" }),
  A({ assetKey: "s5", name: "RC4", assetType: "algorithm", primitive: "symmetric-cipher", algorithm: "RC4", quantumVulnerable: true, quantumThreat: "grover-weakened", severity: "high", dataLifetime: "unknown", recommendation: "Replace RC4 with AES-256-GCM.", source: "source-code", location: "payment-service/legacy.go", line: 7, snippet: "CipherAncient = \"RC4\"" }),
  A({ assetKey: "s6", name: "DH", assetType: "algorithm", primitive: "key-exchange", algorithm: "DH", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "high", dataLifetime: "unknown", recommendation: "Adopt hybrid key exchange (X25519 + ML-KEM-768, FIPS 203).", source: "source-code", location: "payment-service/legacy.go", line: 8, snippet: "diffie-hellman-group1" }),
  A({ assetKey: "s7", name: "AES-256", assetType: "algorithm", primitive: "symmetric-cipher", algorithm: "AES", keySize: 256, quantumVulnerable: false, quantumThreat: "quantum-safe", severity: "info", dataLifetime: "unknown", source: "source-code", location: "payment-service/payments.py", line: 15, snippet: "SYMMETRIC_CIPHER = \"AES-256-GCM\"" }),
  A({ assetKey: "s8", name: "SHA-256", assetType: "algorithm", primitive: "hash", algorithm: "SHA-256", quantumVulnerable: false, quantumThreat: "quantum-safe", severity: "info", dataLifetime: "unknown", source: "source-code", location: "payment-service/auth.js", line: 7, snippet: "createHash('sha256')" }),
  A({ assetKey: "s9", name: "ML-KEM", assetType: "algorithm", primitive: "key-exchange", algorithm: "ML-KEM", quantumVulnerable: false, quantumThreat: "quantum-safe", severity: "info", dataLifetime: "unknown", source: "source-code", location: "payment-service/modern.rs", line: 5, snippet: "KEM = \"ML-KEM-768\"" }),
  A({ assetKey: "s10", name: "ML-DSA", assetType: "algorithm", primitive: "signature", algorithm: "ML-DSA", quantumVulnerable: false, quantumThreat: "quantum-safe", severity: "info", dataLifetime: "unknown", source: "source-code", location: "payment-service/modern.rs", line: 8, snippet: "SIGNATURE = \"ML-DSA-65\"" }),
];

const certAssets: Seed[] = [
  A({ assetKey: "c1", name: "RSA-2048", assetType: "certificate", primitive: "public-key-encryption", algorithm: "RSA", keySize: 2048, quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "long", recommendation: "Migrate signatures to ML-DSA (FIPS 204) and key transport to ML-KEM (FIPS 203).", source: "certificate", location: "certs/api.example.com.pem", snippet: "CN=api.example.com, O=Tessera Demo" }),
  A({ assetKey: "c2", name: "ECDSA P-256", assetType: "certificate", primitive: "public-key-encryption", algorithm: "ECDSA", curve: "P-256", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "long", recommendation: "Migrate to ML-DSA (FIPS 204) or SLH-DSA (FIPS 205).", source: "certificate", location: "certs/ecc.example.com.pem", snippet: "CN=ecc.example.com, O=Tessera Demo" }),
  A({ assetKey: "c3", name: "SHA-1", assetType: "algorithm", primitive: "hash", algorithm: "SHA-1", quantumVulnerable: true, quantumThreat: "grover-weakened", severity: "high", dataLifetime: "long", recommendation: "Replace SHA-1 with SHA-384 or SHA-3.", source: "certificate", location: "certs/legacy-ca.pem", snippet: "signature: SHA-1 (1.2.840.113549.1.1.5)" }),
  A({ assetKey: "c4", name: "RSA", assetType: "algorithm", primitive: "signature", algorithm: "RSA", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "long", recommendation: "Migrate signatures to ML-DSA (FIPS 204) and key transport to ML-KEM (FIPS 203).", source: "certificate", location: "certs/api.example.com.pem", snippet: "signature: sha256WithRSAEncryption" }),
];

const tlsAssets: Seed[] = [
  A({ assetKey: "t1", name: "ECDH Curve25519", assetType: "protocol", primitive: "key-exchange", algorithm: "ECDH", curve: "Curve25519", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "long", recommendation: "Adopt hybrid key exchange (X25519 + ML-KEM-768, FIPS 203).", source: "tls-endpoint", location: "api.example.com:443", snippet: "TLSv1_3, key exchange X25519" }),
  A({ assetKey: "t2", name: "AES-256", assetType: "algorithm", primitive: "symmetric-cipher", algorithm: "AES", keySize: 256, quantumVulnerable: false, quantumThreat: "quantum-safe", severity: "info", dataLifetime: "medium", source: "tls-endpoint", location: "api.example.com:443", snippet: "cipher suite TLS13_AES_256_GCM_SHA384" }),
  A({ assetKey: "t3", name: "ECDH P-256", assetType: "protocol", primitive: "key-exchange", algorithm: "ECDH", curve: "P-256", quantumVulnerable: true, quantumThreat: "shor-broken", severity: "critical", dataLifetime: "long", recommendation: "Adopt hybrid key exchange (X25519 + ML-KEM-768, FIPS 203).", source: "tls-endpoint", location: "legacy.example.com:443", snippet: "TLSv1_2, key exchange secp256r1" }),
  A({ assetKey: "t4", name: "AES-128", assetType: "algorithm", primitive: "symmetric-cipher", algorithm: "AES", keySize: 128, quantumVulnerable: true, quantumThreat: "grover-weakened", severity: "medium", dataLifetime: "medium", recommendation: "Increase symmetric strength to AES-256.", source: "tls-endpoint", location: "legacy.example.com:443", snippet: "cipher suite TLS_ECDHE_RSA_WITH_AES_128_GCM" }),
];

function summarize(list: Seed[]) {
  const total = list.length;
  const vulnerable = list.filter((a) => a.quantumVulnerable).length;
  const safe = list.filter((a) => a.quantumThreat === "quantum-safe").length;
  return {
    totalAssets: total,
    quantumVulnerable: vulnerable,
    complianceScore: total === 0 ? 100 : Math.round((safe / total) * 1000) / 10,
  };
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  let [user] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);
  if (!user) {
    [user] = await db
      .insert(users)
      .values({
        email: DEMO_EMAIL,
        passwordHash,
        apiToken: "tsk_" + randomBytes(24).toString("hex"),
      })
      .returning();
    console.log(`created user ${DEMO_EMAIL}`);
  } else {
    await db.delete(scans).where(eq(scans.userId, user.id)); // cascades to assets
    console.log("cleared existing demo scans");
  }

  const groups: { target: string; list: Seed[] }[] = [
    { target: "source:payment-service", list: sourceAssets },
    { target: "certs:certs/", list: certAssets },
    { target: "tls:api.example.com:443", list: tlsAssets },
  ];

  for (const g of groups) {
    const s = summarize(g.list);
    const [scan] = await db
      .insert(scans)
      .values({ userId: user.id, target: g.target, toolVersion: "1.0.0", generatedAt: new Date(), ...s })
      .returning();
    await db.insert(assets).values(g.list.map((a) => ({ ...a, scanId: scan.id, userId: user.id })));
    console.log(`  + ${g.target}: ${g.list.length} assets`);
  }

  console.log(`\nDone. Sign in at /login with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
