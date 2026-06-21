// Sample auth service — fixture for the Tessera scanner.

const crypto = require("crypto");

// Session signing with ECDSA on the P-256 curve (Shor-broken key exchange/signature).
function signSession(payload, privateKey) {
  const sign = crypto.createSign("SHA256");
  sign.update(payload);
  return sign.sign({ key: privateKey, dsaEncoding: "ieee-p1363" }); // ECDSA prime256v1
}

// Password hashing (acceptable).
function hashPassword(pw, salt) {
  return crypto.createHash("sha256").update(pw + salt).digest("hex");
}

module.exports = { signSession, hashPassword };
