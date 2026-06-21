
use std::path::Path;

use x509_parser::prelude::*;
use x509_parser::public_key::PublicKey;

use crate::cbom::model::{AssetType, CryptoAsset, DataLifetime, Evidence, SourceKind};
use crate::scanners::build_asset;

const CERT_EXTS: &[&str] = &["pem", "crt", "cer", "der", "cert"];

pub fn scan(path: &Path) -> std::io::Result<Vec<CryptoAsset>> {
    let mut assets = Vec::new();
    if path.is_file() {
        scan_file(path, &mut assets);
    } else {
        for entry in walkdir::WalkDir::new(path).into_iter().filter_map(Result::ok) {
            if !entry.file_type().is_file() {
                continue;
            }
            let ext = entry
                .path()
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| e.to_ascii_lowercase());
            if ext.as_deref().map(|e| CERT_EXTS.contains(&e)).unwrap_or(false) {
                scan_file(entry.path(), &mut assets);
            }
        }
    }
    Ok(assets)
}

fn scan_file(path: &Path, out: &mut Vec<CryptoAsset>) {
    let bytes = match std::fs::read(path) {
        Ok(b) => b,
        Err(_) => return,
    };
    let location = path.display().to_string();

    if bytes.starts_with(b"-----BEGIN") {
        for pem in Pem::iter_from_buffer(&bytes).flatten() {
            if let Ok(cert) = pem.parse_x509() {
                parse_cert(&cert, &location, out);
            }
        }
    } else if let Ok((_, cert)) = X509Certificate::from_der(&bytes) {
        parse_cert(&cert, &location, out);
    }
}

fn parse_cert(cert: &X509Certificate, location: &str, out: &mut Vec<CryptoAsset>) {
    let subject = cert.subject().to_string();
    let spki = cert.public_key();
    let pk_oid = spki.algorithm.algorithm.to_id_string();

    let (algo, key_size, curve) = public_key_details(spki, &pk_oid);
    let detail = format!("subject={subject}");
    out.push(build_asset(
        SourceKind::Certificate,
        AssetType::Certificate,
        &algo,
        key_size,
        curve,
        DataLifetime::Long,
        Evidence {
            location: location.to_string(),
            line: None,
            snippet: Some(subject.clone()),
            detail: Some(detail),
        },
    ));

    let sig_oid = cert.signature_algorithm.algorithm.to_id_string();
    let sig_algo = signature_algorithm(&sig_oid);
    out.push(build_asset(
        SourceKind::Certificate,
        AssetType::Algorithm,
        sig_algo,
        None,
        None,
        DataLifetime::Long,
        Evidence {
            location: location.to_string(),
            line: None,
            snippet: Some(format!("signature: {sig_algo} ({sig_oid})")),
            detail: Some(format!("subject={subject}")),
        },
    ));
}

fn public_key_details(
    spki: &SubjectPublicKeyInfo,
    pk_oid: &str,
) -> (String, Option<u32>, Option<String>) {
    match spki.parsed() {
        Ok(PublicKey::RSA(rsa)) => {
            let mut modulus = rsa.modulus;
            while modulus.first() == Some(&0) {
                modulus = &modulus[1..];
            }
            let bits = (modulus.len() * 8) as u32;
            ("RSA".to_string(), Some(round_key_size(bits)), None)
        }
        Ok(PublicKey::EC(_)) => {
            let curve = ec_curve(spki);
            ("ECDSA".to_string(), None, curve)
        }
        Ok(PublicKey::DSA(_)) => ("DSA".to_string(), None, None),
        _ => match pk_oid {
            "1.3.101.112" => ("ED25519".to_string(), None, None),
            "1.3.101.113" => ("ED25519".to_string(), None, None),
            "1.2.840.10045.2.1" => ("ECDSA".to_string(), None, None),
            "1.2.840.113549.1.1.1" => ("RSA".to_string(), None, None),
            "1.2.840.10040.4.1" => ("DSA".to_string(), None, None),
            _ => ("UNKNOWN".to_string(), None, None),
        },
    }
}

fn ec_curve(spki: &SubjectPublicKeyInfo) -> Option<String> {
    let params = spki.algorithm.parameters.as_ref()?;
    let oid = params.as_oid().ok()?;
    Some(match oid.to_id_string().as_str() {
        "1.2.840.10045.3.1.7" => "P-256".to_string(),
        "1.3.132.0.34" => "P-384".to_string(),
        "1.3.132.0.35" => "P-521".to_string(),
        "1.3.132.0.10" => "secp256k1".to_string(),
        other => other.to_string(),
    })
}

fn signature_algorithm(oid: &str) -> &'static str {
    match oid {
        "1.2.840.113549.1.1.4" => "MD5",          // md5WithRSAEncryption
        "1.2.840.113549.1.1.5" => "SHA-1",        // sha1WithRSAEncryption
        "1.2.840.113549.1.1.11" => "RSA",         // sha256WithRSAEncryption
        "1.2.840.113549.1.1.12" => "RSA",         // sha384WithRSAEncryption
        "1.2.840.113549.1.1.13" => "RSA",         // sha512WithRSAEncryption
        "1.2.840.113549.1.1.10" => "RSA",         // RSASSA-PSS
        "1.2.840.10045.4.1" => "ECDSA",           // ecdsa-with-SHA1
        "1.2.840.10045.4.3.2" => "ECDSA",         // ecdsa-with-SHA256
        "1.2.840.10045.4.3.3" => "ECDSA",         // ecdsa-with-SHA384
        "1.2.840.10045.4.3.4" => "ECDSA",         // ecdsa-with-SHA512
        "1.3.101.112" => "ED25519",
        _ => "UNKNOWN",
    }
}

fn round_key_size(bits: u32) -> u32 {
    const STANDARD: &[u32] = &[512, 1024, 2048, 3072, 4096, 8192];
    STANDARD
        .iter()
        .copied()
        .min_by_key(|s| (*s as i64 - bits as i64).abs())
        .filter(|s| (*s as i64 - bits as i64).abs() <= 64)
        .unwrap_or(bits)
}
