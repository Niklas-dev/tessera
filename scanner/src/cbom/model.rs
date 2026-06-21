
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cbom {
    #[serde(rename = "bomFormat")]
    pub bom_format: String,
    #[serde(rename = "specVersion")]
    pub spec_version: String,
    pub metadata: Metadata,
    pub assets: Vec<CryptoAsset>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub summary: Option<Summary>,
}

impl Cbom {
    pub fn new(target: impl Into<String>, assets: Vec<CryptoAsset>) -> Self {
        let summary = Summary::from_assets(&assets);
        Cbom {
            bom_format: "Tessera-CBOM".to_string(),
            spec_version: "1.0".to_string(),
            metadata: Metadata::new(target),
            assets,
            summary: Some(summary),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Metadata {
    #[serde(rename = "generatedAt")]
    pub generated_at: String,
    pub tool: Tool,
    pub target: String,
}

impl Metadata {
    pub fn new(target: impl Into<String>) -> Self {
        Metadata {
            generated_at: chrono::Utc::now().to_rfc3339(),
            tool: Tool {
                name: "tessera".to_string(),
                version: env!("CARGO_PKG_VERSION").to_string(),
            },
            target: target.into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Tool {
    pub name: String,
    pub version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CryptoAsset {
    pub id: String,
    pub name: String,
    pub asset_type: AssetType,
    pub primitive: Primitive,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub algorithm: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub key_size: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub curve: Option<String>,
    pub quantum_vulnerable: bool,
    pub quantum_threat: QuantumThreat,
    pub severity: Severity,
    pub data_lifetime: DataLifetime,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub recommendation: Option<String>,
    pub source: SourceKind,
    pub evidence: Evidence,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Evidence {
    pub location: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub snippet: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AssetType {
    Algorithm,
    Certificate,
    Protocol,
    Key,
    Library,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Primitive {
    PublicKeyEncryption,
    KeyExchange,
    Signature,
    SymmetricCipher,
    Hash,
    Mac,
    Kdf,
    Drbg,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Critical,
    High,
    Medium,
    Low,
    Info,
}

impl Severity {
    pub fn rank(&self) -> u8 {
        match self {
            Severity::Critical => 0,
            Severity::High => 1,
            Severity::Medium => 2,
            Severity::Low => 3,
            Severity::Info => 4,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Severity::Critical => "CRITICAL",
            Severity::High => "HIGH",
            Severity::Medium => "MEDIUM",
            Severity::Low => "LOW",
            Severity::Info => "INFO",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum QuantumThreat {
    ShorBroken,
    GroverWeakened,
    QuantumSafe,
    Unknown,
}

impl QuantumThreat {
    pub fn label(&self) -> &'static str {
        match self {
            QuantumThreat::ShorBroken => "Shor-broken",
            QuantumThreat::GroverWeakened => "Grover-weakened",
            QuantumThreat::QuantumSafe => "Quantum-safe",
            QuantumThreat::Unknown => "Unknown",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DataLifetime {
    Long,
    Medium,
    Short,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SourceKind {
    SourceCode,
    Certificate,
    TlsEndpoint,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub total_assets: usize,
    pub quantum_vulnerable: usize,
    pub by_severity: std::collections::BTreeMap<String, usize>,
    pub compliance_score: f64,
}

impl Summary {
    pub fn from_assets(assets: &[CryptoAsset]) -> Self {
        let total = assets.len();
        let vulnerable = assets.iter().filter(|a| a.quantum_vulnerable).count();
        let mut by_severity: std::collections::BTreeMap<String, usize> = Default::default();
        for a in assets {
            *by_severity
                .entry(a.severity.label().to_lowercase())
                .or_insert(0) += 1;
        }
        let safe = assets
            .iter()
            .filter(|a| a.quantum_threat == QuantumThreat::QuantumSafe)
            .count();
        let compliance_score = if total == 0 {
            100.0
        } else {
            (safe as f64 / total as f64) * 100.0
        };
        Summary {
            total_assets: total,
            quantum_vulnerable: vulnerable,
            by_severity,
            compliance_score: (compliance_score * 10.0).round() / 10.0,
        }
    }
}
