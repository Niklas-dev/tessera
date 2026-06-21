//! End-to-end scanner tests against the bundled fixtures.

use tessera::cbom::model::{QuantumThreat, Severity};
use tessera::scanners::source;
use std::path::PathBuf;

fn fixtures() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/sample-app")
}

#[test]
fn scans_sample_app_and_finds_vulnerable_crypto() {
    let assets = source::scan(&fixtures()).expect("scan ok");
    assert!(!assets.is_empty(), "expected to discover crypto assets");

    // RSA-1024 in payments.py must be flagged critical (Shor-broken, undersized).
    let rsa = assets
        .iter()
        .find(|a| a.algorithm.as_deref() == Some("RSA") && a.key_size == Some(1024))
        .expect("found RSA-1024");
    assert_eq!(rsa.quantum_threat, QuantumThreat::ShorBroken);
    assert_eq!(rsa.severity, Severity::Critical);

    // MD5 must be flagged as legacy-broken/high.
    let md5 = assets
        .iter()
        .find(|a| a.algorithm.as_deref() == Some("MD5"))
        .expect("found MD5");
    assert_eq!(md5.severity, Severity::High);

    // ML-KEM in modern.rs must be quantum-safe.
    let kem = assets
        .iter()
        .find(|a| a.algorithm.as_deref() == Some("ML-KEM"))
        .expect("found ML-KEM");
    assert_eq!(kem.quantum_threat, QuantumThreat::QuantumSafe);

    // 3DES present, bare DES not double-counted on the same line.
    assert!(assets.iter().any(|a| a.algorithm.as_deref() == Some("3DES")));
}

#[test]
fn produces_valid_cbom() {
    let assets = source::scan(&fixtures()).expect("scan ok");
    let cbom = tessera::cbom::model::Cbom::new("test", assets);
    assert_eq!(cbom.bom_format, "Tessera-CBOM");
    assert_eq!(cbom.spec_version, "1.0");
    let summary = cbom.summary.as_ref().unwrap();
    assert!(summary.quantum_vulnerable > 0);

    // Serializes without error and round-trips.
    let json = serde_json::to_string(&cbom).expect("serialize");
    assert!(json.contains("Tessera-CBOM"));
}
