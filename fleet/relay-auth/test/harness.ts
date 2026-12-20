// Shared by the end-to-end tests: a real running service, the relay's own verifier, a host key.
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRelayAuthServer } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { SessionStore } from '../src/session-store.js'
import { loadSigningKey } from '../src/signing-key.js'
import { createRelayTokenVerifier } from '../../../cloud/apps/relay/src/authentication/relay-token-verifier'
import { createStaleIfErrorJWKSet } from '../../../cloud/apps/relay/src/authentication/stale-if-error-jwks'
import type { RelayConfig } from '../../../cloud/apps/relay/src/config'
import type { E2EEKeypair } from '../../../src/main/runtime/rpc/server/pairing/e2ee-keypair'

export const ISSUER = 'https://auth.forca.test'

export type Harness = {
  baseUrl: string
  close: () => Promise<void>
  dataDir: string
}

export async function startService(extraEnv: Record<string, string> = {}): Promise<Harness> {
  const dataDir = mkdtempSync(join(tmpdir(), 'relay-auth-test-'))
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const config = loadConfig({
    SIGNING_KEY: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(),
    ISSUER,
    DATA_DIR: dataDir,
    CLIENT_ID: 'forca-desktop',
    ...extraEnv
  })
  const key = await loadSigningKey(config.signingKey)
  const server = createRelayAuthServer({ config, key, store: new SessionStore(dataDir) })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('expected a TCP address')
  }
  const { port } = address
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    dataDir,
    close: async () => {
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
      rmSync(dataDir, { recursive: true, force: true })
    }
  }
}

// What the relay would build from ORCA_RELAY_AUTH_ISSUER / ORCA_RELAY_JWKS_URL; the verifier reads
// only these three fields.
export function relayVerifier(baseUrl: string) {
  const config = {
    authIssuer: ISSUER,
    authAudience: 'orca-relay',
    jwksUrl: `${baseUrl}/.well-known/jwks.json`
  } as RelayConfig
  return createRelayTokenVerifier(config, createStaleIfErrorJWKSet(new URL(config.jwksUrl)))
}

export function hostKeypair(): E2EEKeypair {
  const publicKey = new Uint8Array(randomBytes(32))
  return {
    publicKey,
    secretKey: new Uint8Array(randomBytes(32)),
    publicKeyB64: Buffer.from(publicKey).toString('base64')
  }
}
