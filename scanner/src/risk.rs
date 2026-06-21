use crate::cbom::model::{DataLifetime, Primitive, QuantumThreat, Severity};

#[derive(Debug, Clone)]
pub struct Classification {
    pub canonical: String,
    pub primitive: Primitive,
    pub quantum_vulnerable: bool,
    pub quantum_threat: QuantumThreat,
    pub severity: Severity,
    pub recommendation: Option<String>,
    pub legacy_broken: bool,
}

const REC_KEM: &str = "Adopt hybrid key exchange (X25519 + ML-KEM-768, FIPS 203).";
const REC_SIG: &str = "Migrate to ML-DSA (FIPS 204) or SLH-DSA (FIPS 205).";
const REC_PKE: &str =
    "Migrate signatures to ML-DSA (FIPS 204) and key transport to ML-KEM (FIPS 203).";

pub fn classify(algo: &str, key_size: Option<u32>, data_lifetime: DataLifetime) -> Classification {
    let a = algo.to_ascii_uppercase();

    let shor = |primitive: Primitive, rec: &str, legacy: bool| Classification {
        canonical: a.clone(),
        primitive,
        quantum_vulnerable: true,
        quantum_threat: QuantumThreat::ShorBroken,
        severity: shor_severity(data_lifetime, legacy),
        recommendation: Some(rec.to_string()),
        legacy_broken: legacy,
    };

    match a.as_str() {
        "RSA" => {
            let legacy = key_size.map(|k| k < 2048).unwrap_or(false);
            return shor(Primitive::PublicKeyEncryption, REC_PKE, legacy);
        }
        "ELGAMAL" | "ECIES" => return shor(Primitive::PublicKeyEncryption, REC_PKE, false),
        "DSA" => {
            let legacy = key_size.map(|k| k < 2048).unwrap_or(false);
            return shor(Primitive::Signature, REC_SIG, legacy);
        }
        "ECDSA" | "EDDSA" | "ED25519" | "ED448" | "SM2" | "GOST" => {
            return shor(Primitive::Signature, REC_SIG, false)
        }
        "ECDH" | "X25519" | "X448" | "DH" | "DIFFIE-HELLMAN" => {
            let legacy = a == "DH" && key_size.map(|k| k < 2048).unwrap_or(false);
            return shor(Primitive::KeyExchange, REC_KEM, legacy);
        }
        _ => {}
    }

    if a == "AES" || a == "CAMELLIA" || a == "ARIA" {
        let bits = key_size.unwrap_or(if a == "AES" { 128 } else { 256 });
        if bits >= 192 {
            return safe(Primitive::SymmetricCipher, &a);
        }
        return Classification {
            canonical: a.clone(),
            primitive: Primitive::SymmetricCipher,
            quantum_vulnerable: true,
            quantum_threat: QuantumThreat::GroverWeakened,
            severity: grover_severity(data_lifetime),
            recommendation: Some(format!("Increase symmetric strength to {a}-256.")),
            legacy_broken: false,
        };
    }
    if matches!(a.as_str(), "CHACHA20" | "SALSA20" | "XCHACHA20") {
        return safe(Primitive::SymmetricCipher, &a);
    }

    let legacy_broken = |primitive: Primitive, rec: &str| Classification {
        canonical: a.clone(),
        primitive,
        quantum_vulnerable: true,
        quantum_threat: QuantumThreat::GroverWeakened,
        severity: Severity::High,
        recommendation: Some(rec.to_string()),
        legacy_broken: true,
    };

    match a.as_str() {
        "3DES" | "TRIPLEDES" | "DESEDE" => {
            return legacy_broken(Primitive::SymmetricCipher, "Replace 3DES with AES-256.")
        }
        "DES" | "BLOWFISH" | "CAST" | "RC2" => {
            return legacy_broken(Primitive::SymmetricCipher, "Replace with AES-256.")
        }
        "RC4" => {
            return legacy_broken(Primitive::SymmetricCipher, "Replace RC4 with AES-256-GCM.")
        }
        "MD5" | "MD4" | "MD2" => {
            return legacy_broken(Primitive::Hash, "Replace with SHA-256 or SHA-3.")
        }
        "SHA-1" | "SHA1" => {
            return legacy_broken(Primitive::Hash, "Replace SHA-1 with SHA-256 or SHA-3.")
        }
        _ => {}
    }

    if a == "RIPEMD" {
        return Classification {
            canonical: a.clone(),
            primitive: Primitive::Hash,
            quantum_vulnerable: true,
            quantum_threat: QuantumThreat::GroverWeakened,
            severity: grover_severity(data_lifetime),
            recommendation: Some("Replace RIPEMD with SHA-256 or SHA-3.".to_string()),
            legacy_broken: false,
        };
    }

    if matches!(
        a.as_str(),
        "SHA-256" | "SHA256" | "SHA-384" | "SHA384" | "SHA-512" | "SHA512" | "SHA-3" | "SHA3"
            | "BLAKE" | "BLAKE2" | "BLAKE3" | "WHIRLPOOL"
    ) {
        return safe(Primitive::Hash, &a);
    }

    if matches!(a.as_str(), "HMAC" | "POLY1305" | "CMAC" | "GMAC") {
        return safe(Primitive::Mac, &a);
    }
    if matches!(a.as_str(), "PBKDF2" | "BCRYPT" | "SCRYPT" | "ARGON2" | "HKDF") {
        return safe(Primitive::Kdf, &a);
    }

    if matches!(a.as_str(), "ML-KEM" | "KYBER" | "MLKEM" | "NTRU" | "FRODO" | "HQC" | "MCELIECE" | "SABER") {
        return safe(Primitive::KeyExchange, "ML-KEM");
    }
    if matches!(
        a.as_str(),
        "ML-DSA" | "DILITHIUM" | "MLDSA" | "SLH-DSA" | "SPHINCS+" | "SPHINCS" | "FALCON" | "XMSS"
    ) {
        return safe(Primitive::Signature, &a);
    }

    Classification {
        canonical: a.clone(),
        primitive: Primitive::Unknown,
        quantum_vulnerable: false,
        quantum_threat: QuantumThreat::Unknown,
        severity: Severity::Info,
        recommendation: None,
        legacy_broken: false,
    }
}

fn safe(primitive: Primitive, canonical: &str) -> Classification {
    Classification {
        canonical: canonical.to_string(),
        primitive,
        quantum_vulnerable: false,
        quantum_threat: QuantumThreat::QuantumSafe,
        severity: Severity::Info,
        recommendation: None,
        legacy_broken: false,
    }
}

fn shor_severity(lifetime: DataLifetime, legacy: bool) -> Severity {
    if legacy {
        return Severity::Critical;
    }
    match lifetime {
        DataLifetime::Long => Severity::Critical,
        DataLifetime::Medium | DataLifetime::Unknown => Severity::High,
        DataLifetime::Short => Severity::Medium,
    }
}

fn grover_severity(lifetime: DataLifetime) -> Severity {
    match lifetime {
        DataLifetime::Long => Severity::High,
        DataLifetime::Medium | DataLifetime::Unknown => Severity::Medium,
        DataLifetime::Short => Severity::Low,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rsa_is_critical_for_long_lived_data() {
        let c = classify("RSA", Some(2048), DataLifetime::Long);
        assert!(c.quantum_vulnerable);
        assert_eq!(c.quantum_threat, QuantumThreat::ShorBroken);
        assert_eq!(c.severity, Severity::Critical);
    }

    #[test]
    fn aes256_is_quantum_safe() {
        let c = classify("AES", Some(256), DataLifetime::Long);
        assert!(!c.quantum_vulnerable);
        assert_eq!(c.quantum_threat, QuantumThreat::QuantumSafe);
    }

    #[test]
    fn aes128_is_grover_weakened() {
        let c = classify("AES", Some(128), DataLifetime::Medium);
        assert_eq!(c.quantum_threat, QuantumThreat::GroverWeakened);
        assert!(c.quantum_vulnerable);
    }

    #[test]
    fn md5_is_legacy_broken_high() {
        let c = classify("MD5", None, DataLifetime::Short);
        assert!(c.legacy_broken);
        assert_eq!(c.severity, Severity::High);
    }

    #[test]
    fn ml_kem_is_safe() {
        let c = classify("ML-KEM", None, DataLifetime::Long);
        assert_eq!(c.quantum_threat, QuantumThreat::QuantumSafe);
        assert_eq!(c.severity, Severity::Info);
    }

    #[test]
    fn ecdh_is_shor_broken_key_exchange() {
        let c = classify("ECDH", None, DataLifetime::Unknown);
        assert_eq!(c.primitive, Primitive::KeyExchange);
        assert_eq!(c.quantum_threat, QuantumThreat::ShorBroken);
    }

    #[test]
    fn chacha20_is_safe() {
        assert!(!classify("CHACHA20", None, DataLifetime::Long).quantum_vulnerable);
    }

    #[test]
    fn blowfish_is_legacy() {
        assert!(classify("BLOWFISH", None, DataLifetime::Short).legacy_broken);
    }

    #[test]
    fn argon2_is_safe_kdf() {
        let c = classify("ARGON2", None, DataLifetime::Long);
        assert_eq!(c.primitive, Primitive::Kdf);
        assert!(!c.quantum_vulnerable);
    }

    #[test]
    fn falcon_is_safe_signature() {
        let c = classify("FALCON", None, DataLifetime::Long);
        assert_eq!(c.quantum_threat, QuantumThreat::QuantumSafe);
    }

    #[test]
    fn sm2_is_shor_broken() {
        assert_eq!(classify("SM2", None, DataLifetime::Long).quantum_threat, QuantumThreat::ShorBroken);
    }
}
