# Tessera

Find and inventory the cryptography in your stack, and see what breaks once
quantum computers can run Shor's algorithm.

Tessera scans source code, dependency manifests, X.509 certificates, and live
TLS endpoints, then produces a **CBOM** (Cryptographic Bill of Materials) with a
quantum-risk rating for every asset. It's two pieces:

- **`tessera`** — a Rust CLI that does the scanning and emits the CBOM.
- **Console** — a Next.js app that ingests CBOMs and gives you an inventory,
  a risk view, and a compliance report.

The CLI and the [CBOM schema](shared/cbom-schema.json) are open. The Console is
the part you'd run for a team.

## Why

NIST published the post-quantum standards in 2024 (ML-KEM, ML-DSA, SLH-DSA), and
NSA's CNSA 2.0 sets migration deadlines toward 2030. The practical blocker for
most teams isn't the new algorithms — it's that nobody knows where RSA, ECDH, or
ECDSA actually live across their estate. Tessera answers that question first.

## Install

Requires Rust (stable).

```bash
cd scanner
cargo build --release
# binary at target/release/tessera
```

## Usage

```bash
# scan a directory (source + dependencies + certificates)
tessera scan all ./path/to/project

# individual surfaces
tessera scan code ./src
tessera scan deps ./project
tessera scan certs ./certs
tessera scan tls example.com:443

# write the CBOM, or export CycloneDX
tessera scan all . --out cbom.json
tessera scan all . --format cyclonedx --out cyclonedx.json

# fail CI when too much vulnerable crypto is present
tessera gate . --max-critical 0 --max-high 10

# guided mode
tessera
```

Each asset is classified as **shor-broken** (RSA/ECC/DH — public-key crypto a
quantum computer breaks outright), **grover-weakened** (short symmetric keys and
already-broken legacy primitives), or **quantum-safe**. Severity also factors in
how long the protected data needs to stay secret.

## Console

```bash
cd web
cp .env.example .env
docker compose up -d        # postgres
npm install
npm run db:push
npm run db:seed             # demo data
npm run dev                 # http://localhost:3000
```

Push scans straight into it:

```bash
tessera scan all . --push http://localhost:3000/api/scans --token <api-token>
```

## How detection works

- **Certificates** and **TLS** are parsed/handshaked properly, so those results
  are accurate.
- **Source** and **dependencies** use pattern matching against algorithm names,
  crypto APIs, and a catalog of known libraries.

Pattern matching is fast and broad but not exhaustive: it can miss crypto that's
selected at runtime or hidden inside a library, and it can over-report on things
like lockfile integrity hashes or algorithm names in comments. Treat a scan as a
strong first inventory, not a proof of completeness. AST/dataflow analysis is on
the roadmap.

## Layout

```
scanner/   Rust CLI
web/        Next.js console
shared/     CBOM JSON schema (the contract between the two)
docs/       architecture, CBOM/risk model, roadmap
```

## License

Apache-2.0.
