
use std::path::Path;

use once_cell::sync::Lazy;
use regex::Regex;
use walkdir::WalkDir;

use crate::cbom::model::{AssetType, CryptoAsset, DataLifetime, Evidence, SourceKind};
use crate::scanners::build_asset;

const LIBRARY_MAP: &[(&str, &str)] = &[
    ("node-forge", "RSA"),
    ("jsonwebtoken", "RSA"),
    ("jws", "RSA"),
    ("jsrsasign", "RSA"),
    ("elliptic", "ECDSA"),
    ("eccrypto", "ECDH"),
    ("secp256k1", "ECDSA"),
    ("tweetnacl", "ED25519"),
    ("@noble/ed25519", "ED25519"),
    ("@noble/secp256k1", "ECDSA"),
    ("pycryptodome", "RSA"),
    ("pycrypto", "RSA"),
    ("rsa", "RSA"),
    ("ecdsa", "ECDSA"),
    ("pyjwt", "RSA"),
    ("python-jose", "RSA"),
    ("ed25519", "ED25519"),
    ("pynacl", "ED25519"),
    ("openssl", "RSA"),
    ("ed25519-dalek", "ED25519"),
    ("x25519-dalek", "ECDH"),
    ("p256", "ECDSA"),
    ("p384", "ECDSA"),
    ("k256", "ECDSA"),
    ("rsa", "RSA"),
    ("golang-jwt", "RSA"),
    ("dgrijalva/jwt-go", "RSA"),
    ("btcec", "ECDSA"),
    ("edwards25519", "ED25519"),
    ("ml-kem", "ML-KEM"),
    ("mlkem", "ML-KEM"),
    ("kyber", "ML-KEM"),
    ("pqcrypto", "ML-KEM"),
    ("liboqs", "ML-KEM"),
    ("dilithium", "ML-DSA"),
];

const MANIFESTS: &[&str] = &[
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "cargo.toml",
    "go.mod",
    "gemfile",
];

static TOML_DEP: Lazy<Regex> = Lazy::new(|| Regex::new(r#"(?m)^\s*([A-Za-z0-9_.\-]+)\s*="#).unwrap());
static REQ_DEP: Lazy<Regex> = Lazy::new(|| Regex::new(r#"(?m)^\s*([A-Za-z0-9_.\-]+)"#).unwrap());
static GEM_DEP: Lazy<Regex> = Lazy::new(|| Regex::new(r#"gem\s+['"]([^'"]+)['"]"#).unwrap());

pub fn scan(path: &Path) -> std::io::Result<Vec<CryptoAsset>> {
    let mut assets = Vec::new();
    let walker = WalkDir::new(path).into_iter().filter_entry(|e| {
        let name = e.file_name().to_string_lossy().to_ascii_lowercase();
        !(e.file_type().is_dir()
            && matches!(name.as_str(), "node_modules" | ".git" | "target" | "vendor" | "dist"))
    });
    for entry in walker.filter_map(Result::ok) {
        if !entry.file_type().is_file() {
            continue;
        }
        let fname = entry.file_name().to_string_lossy().to_ascii_lowercase();
        if !MANIFESTS.contains(&fname.as_str()) {
            continue;
        }
        if let Ok(content) = std::fs::read_to_string(entry.path()) {
            scan_manifest(&fname, &content, &entry.path().display().to_string(), &mut assets);
        }
    }
    Ok(assets)
}

fn scan_manifest(fname: &str, content: &str, location: &str, out: &mut Vec<CryptoAsset>) {
    let deps = extract_deps(fname, content);
    let is_go = fname == "go.mod";

    for (lib, algo) in LIBRARY_MAP {
        let matched = if is_go {
            content.to_ascii_lowercase().contains(lib)
        } else {
            deps.iter().any(|d| d.eq_ignore_ascii_case(lib))
        };
        if !matched {
            continue;
        }
        out.push(build_asset(
            SourceKind::SourceCode,
            AssetType::Library,
            algo,
            None,
            None,
            DataLifetime::Medium,
            Evidence {
                location: location.to_string(),
                line: None,
                snippet: Some(format!("dependency: {lib}")),
                detail: Some(format!("{lib} provides {algo}")),
            },
        ));
    }
}

fn extract_deps(fname: &str, content: &str) -> Vec<String> {
    match fname {
        "package.json" => extract_package_json(content),
        "requirements.txt" => REQ_DEP
            .captures_iter(content)
            .filter_map(|c| c.get(1).map(|m| m.as_str().to_string()))
            .filter(|s| !s.starts_with('#'))
            .collect(),
        "gemfile" => GEM_DEP
            .captures_iter(content)
            .filter_map(|c| c.get(1).map(|m| m.as_str().to_string()))
            .collect(),
        _ => TOML_DEP
            .captures_iter(content)
            .filter_map(|c| c.get(1).map(|m| m.as_str().to_string()))
            .collect(),
    }
}

fn extract_package_json(content: &str) -> Vec<String> {
    let Ok(json) = serde_json::from_str::<serde_json::Value>(content) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for key in ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"] {
        if let Some(obj) = json.get(key).and_then(|v| v.as_object()) {
            out.extend(obj.keys().cloned());
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flags_vulnerable_npm_libs() {
        let pkg = r#"{ "dependencies": { "elliptic": "^6.5.4", "express": "^4" },
                       "devDependencies": { "node-forge": "^1.3.0" } }"#;
        let mut out = Vec::new();
        scan_manifest("package.json", pkg, "package.json", &mut out);
        let algos: Vec<_> = out.iter().filter_map(|a| a.algorithm.as_deref()).collect();
        assert!(algos.contains(&"ECDSA"));
        assert!(algos.contains(&"RSA"));
        assert!(out.iter().all(|a| a.asset_type == AssetType::Library));
    }

    #[test]
    fn flags_python_requirements() {
        let req = "Django==4.2\npycryptodome==3.19\npyjwt>=2.0\n# comment\n";
        let mut out = Vec::new();
        scan_manifest("requirements.txt", req, "requirements.txt", &mut out);
        assert!(out.iter().any(|a| a.quantum_vulnerable));
    }
}
