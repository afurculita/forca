// Prints a new ES256 private key for SIGNING_KEY. Usage: node scripts/generate-key.mjs [--jwk]
// Store the output as a secret (Coolify env var). Changing it signs every relay token with a new key;
// the relay picks the new key list up within its cache time.
import { generateKeyPairSync } from 'node:crypto'

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
if (process.argv.includes('--jwk')) {
  console.log(JSON.stringify(privateKey.export({ format: 'jwk' })))
} else {
  console.log(privateKey.export({ format: 'pem', type: 'pkcs8' }).toString().trim())
}
