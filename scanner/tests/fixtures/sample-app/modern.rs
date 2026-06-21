// Sample modern crypto module — fixture for the Tessera scanner.
// This file is already post-quantum ready and should score as quantum-safe.

/// Key encapsulation using ML-KEM-768 (FIPS 203 / formerly Kyber).
pub const KEM: &str = "ML-KEM-768";

/// Signatures using ML-DSA (FIPS 204 / formerly Dilithium).
pub const SIGNATURE: &str = "ML-DSA-65";

/// Bulk encryption with AES-256-GCM.
pub const AEAD: &str = "AES-256-GCM";
