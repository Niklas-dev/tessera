# Sample payments module — intentionally contains quantum-vulnerable crypto
# for Tessera scanner fixtures. Do NOT use any of this in production.

from cryptography.hazmat.primitives.asymmetric import rsa
import hashlib

# CRITICAL: undersized RSA used to protect long-lived cardholder data.
private_key = rsa.generate_private_key(public_exponent=65537, key_size=1024)

# Card tokens hashed with a broken algorithm.
def token(card_number: str) -> str:
    return hashlib.md5(card_number.encode()).hexdigest()

# Data-at-rest encryption (this part is fine).
SYMMETRIC_CIPHER = "AES-256-GCM"
