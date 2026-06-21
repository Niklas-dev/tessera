
pub mod certs;
pub mod deps;
pub mod source;
pub mod tls;

use crate::cbom::model::{
    AssetType, CryptoAsset, DataLifetime, Evidence, SourceKind,
};
use crate::risk::classify;
use sha2::{Digest, Sha256};

const SENSITIVE_HINTS: &[&str] = &[
    "card", "payment", "billing", "ssn", "pii", "secret", "token", "password",
    "passwd", "credential", "vault", "archive", "backup", "identity", "sign",
    "jwt", "session", "private", "master", "kms", "patient", "health", "medical",
];

pub fn infer_data_lifetime(context: &str) -> DataLifetime {
    let lower = context.to_ascii_lowercase();
    if SENSITIVE_HINTS.iter().any(|k| lower.contains(k)) {
        DataLifetime::Long
    } else {
        DataLifetime::Unknown
    }
}

pub fn asset_id(parts: &[&str]) -> String {
    let mut h = Sha256::new();
    for p in parts {
        h.update(p.as_bytes());
        h.update(b"|");
    }
    let digest = h.finalize();
    digest[..8].iter().map(|b| format!("{:02x}", b)).collect()
}

#[allow(clippy::too_many_arguments)]
pub fn build_asset(
    source: SourceKind,
    asset_type: AssetType,
    algorithm: &str,
    key_size: Option<u32>,
    curve: Option<String>,
    data_lifetime: DataLifetime,
    evidence: Evidence,
) -> CryptoAsset {
    let c = classify(algorithm, key_size, data_lifetime);

    let display_name = match (key_size, &curve) {
        (_, Some(curve)) => format!("{} {}", c.canonical, curve),
        (Some(bits), None) => format!("{}-{}", c.canonical, bits),
        (None, None) => c.canonical.clone(),
    };

    let line_str = evidence.line.map(|l| l.to_string()).unwrap_or_default();
    let id = asset_id(&[
        &format!("{:?}", source),
        &evidence.location,
        &line_str,
        &c.canonical,
        &display_name,
    ]);

    CryptoAsset {
        id,
        name: display_name,
        asset_type,
        primitive: c.primitive,
        algorithm: Some(c.canonical),
        key_size,
        curve,
        quantum_vulnerable: c.quantum_vulnerable,
        quantum_threat: c.quantum_threat,
        severity: c.severity,
        data_lifetime,
        recommendation: c.recommendation,
        source,
        evidence,
    }
}
