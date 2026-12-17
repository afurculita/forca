import { createHash, randomBytes } from 'node:crypto'
import { SignJWT } from 'jose'
import type { SigningKey } from './signing-key.js'

export const RELAY_TOKEN_AUDIENCE = 'orca-relay'
export const RELAY_TOKEN_TTL_SECONDS = 5 * 60

// Same rule as the relay (cloud/apps/relay/src/connections/host-session-registry.ts): plain
// padded base64, no stray characters, and exactly 32 bytes once decoded.
export function decodeCanonicalBase64(value: string, bytes: number): Uint8Array | null {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    return null
  }
  const decoded = Buffer.from(value, 'base64')
  return decoded.length === bytes && decoded.toString('base64') === value ? decoded : null
}

// The relay checks the Mac's hello against this; a token for another key is useless there.
export function relayHostIdFor(publicKey: Uint8Array): string {
  return createHash('sha256').update(publicKey).digest('base64url').slice(0, 16)
}

export type RelayTokenRequest = { relayHostId: string; hostPublicKeyB64: string }

export function readRelayTokenRequest(body: unknown): RelayTokenRequest | null {
  if (!body || typeof body !== 'object') {
    return null
  }
  const { relayHostId, hostPublicKeyB64 } = body as Record<string, unknown>
  if (typeof relayHostId !== 'string' || !/^[A-Za-z0-9_-]{16}$/.test(relayHostId)) {
    return null
  }
  if (typeof hostPublicKeyB64 !== 'string') {
    return null
  }
  return { relayHostId, hostPublicKeyB64 }
}

export async function signRelayToken(input: {
  key: SigningKey
  issuer: string
  subject: string
  profileId: string
  relayHostId: string
  nowMs: number
}): Promise<{ relayToken: string; expiresAt: number }> {
  const issuedAt = Math.floor(input.nowMs / 1000)
  const expiresAtSeconds = issuedAt + RELAY_TOKEN_TTL_SECONDS
  const relayToken = await new SignJWT({
    prof: input.profileId,
    relayHostId: input.relayHostId,
    purpose: 'host-control'
  })
    .setProtectedHeader({ alg: 'ES256', kid: input.key.kid, typ: 'JWT' })
    .setIssuer(input.issuer)
    .setSubject(input.subject)
    .setAudience(RELAY_TOKEN_AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAtSeconds)
    .setJti(randomBytes(12).toString('base64url'))
    .sign(input.key.privateKey)
  return { relayToken, expiresAt: expiresAtSeconds * 1000 }
}
