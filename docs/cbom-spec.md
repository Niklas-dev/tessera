# Tessera CBOM & Risk Model

The canonical schema is [`shared/cbom-schema.json`](../shared/cbom-schema.json). This
document explains the **risk model** that populates it.

## Quantum threat classification

Every discovered asset is classified into one of:

| `quantumThreat` | Meaning | Example algorithms |
|-----------------|---------|--------------------|
| `shor-broken` | Fully broken by Shor's algorithm on a CRQC. Public-key crypto whose security rests on integer factorization or discrete log. | RSA, DSA, DH, ECDH, ECDSA, EdDSA |
| `grover-weakened` | Security halved by Grover's algorithm. Safe only with large enough parameters. | AES-128 (weakened), SHA-256 (as 128-bit collision), 3DES, MD5/SHA-1 (already broken) |
| `quantum-safe` | No known practical quantum attack. | ML-KEM, ML-DSA, SLH-DSA, AES-256, SHA-384/512 |
| `unknown` | Could not be classified. | — |

## Severity

Severity combines the quantum threat with a **data-lifetime** heuristic, because the
HNDL threat is only urgent for data that must stay confidential for years.

| quantumThreat | dataLifetime = long | medium | short |
|---------------|---------------------|--------|-------|
| `shor-broken` | **critical** | high | medium |
| `grover-weakened` (undersized) | high | medium | low |
| `quantum-safe` | info | info | info |

Already-broken classical primitives (MD5, SHA-1, RSA-1024, 3DES) are always at least
**high** regardless of quantum considerations.

## Compliance score

`complianceScore = 100 * quantum-safe assets / total assets`.

This maps to the migration goal of NSA **CNSA 2.0** and the NIST PQC standards: a
score of 100 means no `shor-broken` or undersized `grover-weakened` assets remain.

## Recommendations

Each vulnerable asset carries a concrete migration target:

| From | Recommended PQC target |
|------|------------------------|
| RSA / ECDH key exchange | **ML-KEM** (FIPS 203) — hybrid X25519+ML-KEM-768 during transition |
| RSA / ECDSA / EdDSA signatures | **ML-DSA** (FIPS 204) or **SLH-DSA** (FIPS 205) |
| AES-128 | **AES-256** |
| SHA-1 / MD5 | **SHA-384** or SHA-3 |
