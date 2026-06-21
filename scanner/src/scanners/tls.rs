
use std::io::Write;
use std::net::TcpStream;
use std::sync::Arc;
use std::time::Duration;

use rustls::pki_types::ServerName;
use rustls::{ClientConfig, ClientConnection, RootCertStore};

use crate::cbom::model::{AssetType, CryptoAsset, DataLifetime, Evidence, SourceKind};
use crate::scanners::build_asset;

pub fn scan(endpoint: &str) -> Result<Vec<CryptoAsset>, String> {
    let _ = rustls::crypto::ring::default_provider().install_default();

    let (host, port) = parse_endpoint(endpoint);
    let location = format!("{host}:{port}");

    let mut roots = RootCertStore::empty();
    roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    let config = ClientConfig::builder()
        .with_root_certificates(roots)
        .with_no_client_auth();

    let server_name = ServerName::try_from(host.clone()).map_err(|e| e.to_string())?;
    let mut conn =
        ClientConnection::new(Arc::new(config), server_name).map_err(|e| e.to_string())?;

    let addr = format!("{host}:{port}");
    let mut sock = TcpStream::connect(&addr).map_err(|e| format!("connect {addr}: {e}"))?;
    sock.set_read_timeout(Some(Duration::from_secs(10))).ok();
    sock.set_write_timeout(Some(Duration::from_secs(10))).ok();

    while conn.is_handshaking() {
        conn.complete_io(&mut sock)
            .map_err(|e| format!("tls handshake: {e}"))?;
    }
    conn.writer().flush().ok();

    let version = conn
        .protocol_version()
        .map(|v| format!("{v:?}"))
        .unwrap_or_else(|| "unknown".into());
    let suite = conn
        .negotiated_cipher_suite()
        .map(|s| format!("{:?}", s.suite()))
        .unwrap_or_else(|| "unknown".into());
    let kx = conn
        .negotiated_key_exchange_group()
        .map(|g| format!("{:?}", g.name()))
        .unwrap_or_else(|| "unknown".into());

    let mut assets = Vec::new();

    let (kx_algo, curve) = classify_kx(&kx);
    assets.push(build_asset(
        SourceKind::TlsEndpoint,
        AssetType::Protocol,
        &kx_algo,
        None,
        curve,
        DataLifetime::Long,
        Evidence {
            location: location.clone(),
            line: None,
            snippet: Some(format!("{version}, key exchange {kx}")),
            detail: Some(format!("version={version}; kx={kx}; suite={suite}")),
        },
    ));

    if let Some((sym_algo, bits)) = classify_suite(&suite) {
        assets.push(build_asset(
            SourceKind::TlsEndpoint,
            AssetType::Algorithm,
            &sym_algo,
            bits,
            None,
            DataLifetime::Medium,
            Evidence {
                location: location.clone(),
                line: None,
                snippet: Some(format!("cipher suite {suite}")),
                detail: Some(format!("version={version}; suite={suite}")),
            },
        ));
    }

    Ok(assets)
}

fn parse_endpoint(endpoint: &str) -> (String, u16) {
    match endpoint.rsplit_once(':') {
        Some((h, p)) if p.chars().all(|c| c.is_ascii_digit()) && !p.is_empty() => {
            (h.to_string(), p.parse().unwrap_or(443))
        }
        _ => (endpoint.to_string(), 443),
    }
}

fn classify_kx(kx: &str) -> (String, Option<String>) {
    let u = kx.to_ascii_uppercase();
    if u.contains("MLKEM") || u.contains("KYBER") || u.contains("KEM") {
        return ("ML-KEM".to_string(), None); // hybrid PQC group → quantum-safe
    }
    if u.contains("X25519") {
        return ("ECDH".to_string(), Some("Curve25519".to_string()));
    }
    if u.contains("SECP256") {
        return ("ECDH".to_string(), Some("P-256".to_string()));
    }
    if u.contains("SECP384") {
        return ("ECDH".to_string(), Some("P-384".to_string()));
    }
    if u.contains("SECP521") {
        return ("ECDH".to_string(), Some("P-521".to_string()));
    }
    if u.contains("FFDHE") {
        return ("DH".to_string(), None);
    }
    ("ECDH".to_string(), None)
}

fn classify_suite(suite: &str) -> Option<(String, Option<u32>)> {
    let u = suite.to_ascii_uppercase();
    if u.contains("AES_256") || u.contains("AES256") {
        Some(("AES".to_string(), Some(256)))
    } else if u.contains("AES_128") || u.contains("AES128") {
        Some(("AES".to_string(), Some(128)))
    } else if u.contains("CHACHA20") {
        Some(("AES".to_string(), Some(256)))
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_host_and_port() {
        assert_eq!(parse_endpoint("example.com:8443"), ("example.com".into(), 8443));
        assert_eq!(parse_endpoint("example.com"), ("example.com".into(), 443));
    }

    #[test]
    fn x25519_is_ecdh() {
        let (algo, curve) = classify_kx("X25519");
        assert_eq!(algo, "ECDH");
        assert_eq!(curve.as_deref(), Some("Curve25519"));
    }

    #[test]
    fn hybrid_group_is_ml_kem() {
        let (algo, _) = classify_kx("X25519MLKEM768");
        assert_eq!(algo, "ML-KEM");
    }
}
