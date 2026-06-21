# Architecture

Tessera is an **open-core** platform: an OSS discovery engine that drives adoption,
and a commercial console that turns discovery into governance.

```
                ┌─────────────────────────────────────────────┐
                │                 tessera CLI                 │
                │                  (Rust, OSS)                │
                │                                             │
   source ─────►│  scanners::source ┐                        │
   *.pem/*.der ►│  scanners::certs  ├──► risk engine ──► CBOM │──┐
   host:port ──►│  scanners::tls    ┘                        │  │
                └─────────────────────────────────────────────┘  │
                                                                  │ JSON
                          shared/cbom-schema.json  ◄──────────────┤ (validated)
                                                                  │
                ┌─────────────────────────────────────────────┐  │
                │              Tessera Console                │  │
                │            (Next.js, commercial)            │◄─┘
                │                                             │
                │  POST /api/scans  ─► validate ─► Postgres   │
                │                                   (Drizzle) │
                │  Inventory · Risk heatmap · Compliance      │
                └─────────────────────────────────────────────┘
```

## Components

### Scanner (`/scanner`)
A single static Rust binary. Three independent scanners implement a common
`Scanner` trait and each emit `CryptoAsset` records:

- **`source`** — walks a directory and pattern-matches cryptographic API usage and
  algorithm identifiers across common languages.
- **`certs`** — parses X.509 certificates (PEM/DER) and extracts public-key
  algorithm, key size, and signature algorithm.
- **`tls`** — performs a TLS handshake against a live endpoint and records the
  negotiated cipher suite and key-exchange group.

The **risk engine** (`risk.rs`) classifies every asset against the quantum threat
model and assigns a severity. The **CBOM serializer** (`cbom/cyclonedx.rs`) writes a
document conforming to [`shared/cbom-schema.json`](../shared/cbom-schema.json).

### Console (`/web`)
A Next.js 15 (App Router) application:

- **Ingest** — `POST /api/scans` accepts a CBOM, validates it against the shared
  schema, and persists assets to Postgres via Drizzle.
- **Views** — Inventory (sortable asset table), Risk (quantum-exposure heatmap),
  Compliance (NIST PQC / CNSA 2.0 readiness).
- **Auth** — email + password scaffolding, ready to extend to multi-tenant orgs.

## The contract

The single source of truth is [`shared/cbom-schema.json`](../shared/cbom-schema.json).
The Rust structs in `scanner/src/cbom/model.rs` and the TypeScript types in
`web/src/lib/cbom.ts` both mirror it. Changing the format means changing the schema
first, then both mirrors.
