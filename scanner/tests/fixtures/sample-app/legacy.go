// Sample legacy transport layer — fixture for the Tessera scanner.
package legacy

// Historical ciphers retained for "compatibility" — all should be flagged.
const (
	CipherLegacy   = "3DES-EDE-CBC" // weak, must move to AES-256
	CipherAncient  = "RC4"          // broken stream cipher
	KeyExchangeOld = "diffie-hellman-group1"
)

// Note: also references DES directly in a comment to exercise overlap handling.
// DES was the original block cipher here.
