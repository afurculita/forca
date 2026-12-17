import { createPrivateKey, createPublicKey, type JsonWebKey, type KeyObject } from 'node:crypto'
import { calculateJwkThumbprint, type JWK } from 'jose'

export type SigningKey = {
  privateKey: KeyObject
  kid: string
  publicJwk: JWK
}

function parsePrivateKey(raw: string): KeyObject {
  const text = raw.trim()
  if (text.startsWith('{')) {
    let jwk: JsonWebKey
    try {
      jwk = JSON.parse(text) as JsonWebKey
    } catch {
      throw new Error('SIGNING_KEY is not valid JWK JSON')
    }
    if (typeof jwk.d !== 'string') {
      throw new Error('SIGNING_KEY JWK must be a private key (it has no "d")')
    }
    return createPrivateKey({ key: jwk, format: 'jwk' })
  }
  // Coolify and shells often store a PEM with literal \n instead of line breaks.
  return createPrivateKey({ key: text.replace(/\\n/g, '\n'), format: 'pem' })
}

// The relay accepts ES256 only, so any other key is refused at start rather than at first use.
export async function loadSigningKey(raw: string): Promise<SigningKey> {
  const privateKey = parsePrivateKey(raw)
  const details = privateKey.asymmetricKeyDetails
  if (privateKey.asymmetricKeyType !== 'ec' || details?.namedCurve !== 'prime256v1') {
    throw new Error('SIGNING_KEY must be an EC P-256 (ES256) private key')
  }
  const exported = createPublicKey(privateKey).export({ format: 'jwk' })
  const base: JWK = { kty: exported.kty, crv: exported.crv, x: exported.x, y: exported.y }
  const kid = await calculateJwkThumbprint(base)
  return { privateKey, kid, publicJwk: { ...base, kid, alg: 'ES256', use: 'sig' } }
}
