
use serde_json::{json, Value};

use super::model::{Cbom, Primitive};

pub fn to_cyclonedx(cbom: &Cbom) -> Value {
    let components: Vec<Value> = cbom
        .assets
        .iter()
        .map(|a| {
            json!({
                "type": "cryptographic-asset",
                "bom-ref": a.id,
                "name": a.name,
                "cryptoProperties": {
                    "assetType": format!("{:?}", a.asset_type).to_lowercase(),
                    "algorithmProperties": {
                        "primitive": primitive_str(a.primitive),
                        "parameterSetIdentifier": a.key_size.map(|k| k.to_string()),
                        "curve": a.curve,
                    },
                    "quantumSecurityLevel": if a.quantum_vulnerable { 0 } else { 1 },
                },
                "properties": [
                    { "name": "tessera:severity", "value": a.severity.label() },
                    { "name": "tessera:quantumThreat", "value": a.quantum_threat.label() },
                    { "name": "tessera:source", "value": format!("{:?}", a.source) },
                    { "name": "tessera:location", "value": a.evidence.location },
                ],
            })
        })
        .collect();

    json!({
        "bomFormat": "CycloneDX",
        "specVersion": "1.6",
        "version": 1,
        "metadata": {
            "timestamp": cbom.metadata.generated_at,
            "tools": {
                "components": [
                    { "type": "application", "name": cbom.metadata.tool.name, "version": cbom.metadata.tool.version }
                ]
            },
            "properties": [
                { "name": "tessera:target", "value": cbom.metadata.target }
            ]
        },
        "components": components
    })
}

fn primitive_str(p: Primitive) -> &'static str {
    match p {
        Primitive::PublicKeyEncryption => "pke",
        Primitive::KeyExchange => "key-agree",
        Primitive::Signature => "signature",
        Primitive::SymmetricCipher => "block-cipher",
        Primitive::Hash => "hash",
        Primitive::Mac => "mac",
        Primitive::Kdf => "kdf",
        Primitive::Drbg => "drbg",
        Primitive::Unknown => "other",
    }
}
