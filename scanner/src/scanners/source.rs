
use std::path::Path;

use once_cell::sync::Lazy;
use regex::Regex;
use walkdir::WalkDir;

use crate::cbom::model::{AssetType, CryptoAsset, Evidence, SourceKind};
use crate::scanners::{build_asset, infer_data_lifetime};

const MAX_FILE_BYTES: u64 = 2 * 1024 * 1024;

const SKIP_DIRS: &[&str] = &[
    "target", "node_modules", ".git", "dist", "build", "vendor", ".next", ".venv",
    "venv", "__pycache__", ".idea", ".vscode",
];

const TEXT_EXTS: &[&str] = &[
    "rs", "py", "js", "jsx", "ts", "tsx", "java", "go", "c", "cc", "cpp", "h", "hpp",
    "cs", "rb", "php", "kt", "swift", "scala", "sh", "yaml", "yml", "toml", "conf",
    "cfg", "ini", "tf", "gradle", "txt",
];

struct Rule {
    re: Regex,
    algo: &'static str,
    asset_type: AssetType,
}

static RULES: Lazy<Vec<Rule>> = Lazy::new(|| {
    let r = |pat: &str, algo: &'static str, t: AssetType| Rule {
        re: Regex::new(pat).expect("valid regex"),
        algo,
        asset_type: t,
    };
    vec![
        r(r"(?i)\brsa\b", "RSA", AssetType::Algorithm),
        r(r"(?i)\becdsa\b", "ECDSA", AssetType::Algorithm),
        r(r"(?i)\becdh\b|x25519|curve25519", "ECDH", AssetType::Algorithm),
        r(r"(?i)ed25519|ed448", "ED25519", AssetType::Algorithm),
        r(r"(?i)diffie-?hellman|dhparam", "DH", AssetType::Algorithm),
        r(r"(?i)\bdsa\b", "DSA", AssetType::Algorithm),
        r(r"(?i)\baes\b|aes[-_]?(?:128|192|256)", "AES", AssetType::Algorithm),
        r(r"(?i)3des|triple-?des|des-?ede", "3DES", AssetType::Algorithm),
        r(r"(?i)\bdes\b", "DES", AssetType::Algorithm),
        r(r"(?i)\brc4\b|arc4", "RC4", AssetType::Algorithm),
        r(r"(?i)\bmd5\b", "MD5", AssetType::Algorithm),
        r(r"(?i)sha-?1\b", "SHA-1", AssetType::Algorithm),
        r(r"(?i)sha-?256", "SHA-256", AssetType::Algorithm),
        r(r"(?i)sha-?384|sha-?512", "SHA-512", AssetType::Algorithm),
        r(r"(?i)ml-?kem|kyber", "ML-KEM", AssetType::Algorithm),
        r(r"(?i)ml-?dsa|dilithium", "ML-DSA", AssetType::Algorithm),
        r(r"(?i)slh-?dsa|sphincs", "SLH-DSA", AssetType::Algorithm),
    ]
});

static RSA_BITS: Lazy<Regex> = Lazy::new(|| Regex::new(r"\b(512|1024|2048|3072|4096)\b").unwrap());
static AES_BITS: Lazy<Regex> = Lazy::new(|| Regex::new(r"(?i)\b(128|192|256)\b").unwrap());
static CURVE: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r"(?i)(secp256r1|prime256v1|p-?256|secp384r1|p-?384|secp521r1|p-?521|secp256k1|curve25519)")
        .unwrap()
});

pub fn scan(path: &Path) -> std::io::Result<Vec<CryptoAsset>> {
    let mut assets = Vec::new();

    let walker = WalkDir::new(path).into_iter().filter_entry(|e| {
        let name = e.file_name().to_string_lossy();
        !(e.file_type().is_dir() && SKIP_DIRS.contains(&name.as_ref()))
    });

    for entry in walker.filter_map(Result::ok) {
        if !entry.file_type().is_file() {
            continue;
        }
        let p = entry.path();
        let ext = p
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.to_ascii_lowercase());
        let is_text = ext.as_deref().map(|e| TEXT_EXTS.contains(&e)).unwrap_or(false);
        if !is_text {
            continue;
        }
        if entry.metadata().map(|m| m.len()).unwrap_or(0) > MAX_FILE_BYTES {
            continue;
        }
        let content = match std::fs::read_to_string(p) {
            Ok(c) => c,
            Err(_) => continue, // skip non-UTF8 / unreadable
        };
        scan_text(&content, &p.display().to_string(), &mut assets);
    }

    Ok(assets)
}

fn scan_text(content: &str, location: &str, out: &mut Vec<CryptoAsset>) {
    for (idx, line) in content.lines().enumerate() {
        let line_no = (idx + 1) as u32;
        let mut found: Vec<&'static str> = Vec::new();

        for rule in RULES.iter() {
            if rule.re.is_match(line) {
                found.push(rule.algo);
            }
        }
        if found.is_empty() {
            continue;
        }
        if found.contains(&"3DES") {
            found.retain(|a| *a != "DES");
        }
        if found.contains(&"ML-DSA") {
            found.retain(|a| *a != "DSA");
        }

        let lifetime = infer_data_lifetime(&format!("{location} {line}"));

        for algo in &found {
            let rule = RULES.iter().find(|r| r.algo == *algo).unwrap();
            let (key_size, curve) = extract_params(algo, line);
            let snippet = line.trim();
            let snippet = if snippet.len() > 160 {
                format!("{}…", &snippet[..160])
            } else {
                snippet.to_string()
            };
            let evidence = Evidence {
                location: location.to_string(),
                line: Some(line_no),
                snippet: Some(snippet),
                detail: None,
            };
            out.push(build_asset(
                SourceKind::SourceCode,
                rule.asset_type,
                algo,
                key_size,
                curve,
                lifetime,
                evidence,
            ));
        }
    }
}

fn extract_params(algo: &str, line: &str) -> (Option<u32>, Option<String>) {
    let key_size = match algo {
        "RSA" | "DSA" | "DH" => RSA_BITS
            .captures(line)
            .and_then(|c| c.get(1))
            .and_then(|m| m.as_str().parse().ok()),
        "AES" => AES_BITS
            .captures(line)
            .and_then(|c| c.get(1))
            .and_then(|m| m.as_str().parse().ok()),
        _ => None,
    };
    let curve = if matches!(algo, "ECDSA" | "ECDH") {
        CURVE.captures(line).and_then(|c| c.get(1)).map(|m| {
            let raw = m.as_str().to_ascii_lowercase();
            match raw.as_str() {
                "secp256r1" | "prime256v1" | "p-256" | "p256" => "P-256".to_string(),
                "secp384r1" | "p-384" | "p384" => "P-384".to_string(),
                "secp521r1" | "p-521" | "p521" => "P-521".to_string(),
                "secp256k1" => "secp256k1".to_string(),
                "curve25519" => "Curve25519".to_string(),
                other => other.to_string(),
            }
        })
    } else {
        None
    };
    (key_size, curve)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_rsa_with_key_size() {
        let mut out = Vec::new();
        scan_text("key = RSA.generate(2048)\n", "mem://t.py", &mut out);
        let rsa = out.iter().find(|a| a.algorithm.as_deref() == Some("RSA")).unwrap();
        assert_eq!(rsa.key_size, Some(2048));
        assert!(rsa.quantum_vulnerable);
    }

    #[test]
    fn detects_aes_256_as_safe() {
        let mut out = Vec::new();
        scan_text("cipher = AES-256-GCM\n", "mem://t.go", &mut out);
        let aes = out.iter().find(|a| a.algorithm.as_deref() == Some("AES")).unwrap();
        assert_eq!(aes.key_size, Some(256));
        assert!(!aes.quantum_vulnerable);
    }

    #[test]
    fn three_des_does_not_double_count_des() {
        let mut out = Vec::new();
        scan_text("cipher = 3DES\n", "mem://t.java", &mut out);
        let algos: Vec<_> = out.iter().filter_map(|a| a.algorithm.as_deref()).collect();
        assert!(algos.contains(&"3DES"));
        assert!(!algos.contains(&"DES"));
    }

    #[test]
    fn detects_curve_for_ecdsa() {
        let mut out = Vec::new();
        scan_text("sig = ECDSA with prime256v1\n", "mem://t.c", &mut out);
        let ec = out.iter().find(|a| a.algorithm.as_deref() == Some("ECDSA")).unwrap();
        assert_eq!(ec.curve.as_deref(), Some("P-256"));
    }
}
