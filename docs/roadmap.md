# Roadmap

v1 proves the **discover → score → report** loop. Everything below is deliberately
out of scope for v1 and tracked here.

## Pillar 1 — Discovery (the wedge) — *v1 ✅, deepening next*
- [x] Source-code, certificate, and TLS scanners
- [x] CycloneDX-aligned CBOM output + quantum-risk scoring
- [ ] **AST/dataflow** source analysis (replace pattern matching) for reachability
- [ ] **Dependency & binary** scanning — linked crypto libraries, OpenSSL versions
- [ ] **HSM / KMS / cloud KMS** inventory connectors
- [ ] Secrets & hardcoded-key detection with entropy analysis

## Pillar 2 — Governance (the commercial core) — *v1 ✅, expanding*
- [x] CBOM ingest, inventory, risk heatmap, compliance report
- [ ] Multi-tenant **organizations + RBAC**
- [ ] **Continuous monitoring** — re-scan in CI/CD, diff CBOMs, alert on regressions
- [ ] Policy engine — block deploys that introduce `shor-broken` assets
- [ ] Exportable **compliance reports** (NIST PQC, CNSA 2.0, PCI, auditor-ready PDF)

## Pillar 3 — Migration & runtime — *future*
- [ ] **Hybrid-TLS** migration tooling + reference configs (X25519+ML-KEM-768)
- [ ] Crypto-agility advisor — prioritized, sequenced migration roadmap
- [ ] **Runtime guardrail proxy** — enforce algorithm policy on live connections
- [ ] Cryptographic provenance — sign and attest CBOMs (Sigstore)

## Go-to-market milestones
- [ ] Publish the scanner as an OSS release (Homebrew, cargo, GitHub Releases)
- [ ] "PQC Readiness Assessment" paid offering (scan + CBOM + risk report)
- [ ] Hosted SaaS console with team billing
