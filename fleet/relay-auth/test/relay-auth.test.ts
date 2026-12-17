// End-to-end checks against a real running service. The Mac side is the Mac's own code
// (src/main/...), and the relay side is the relay's own verifier (cloud/apps/relay/...), imported
// as they are, so a drift in either breaks these tests.
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createRelayAuthServer } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { SessionStore } from '../src/session-store.js'
import { loadSigningKey } from '../src/signing-key.js'
import { createRelayTokenVerifier } from '../../../cloud/apps/relay/src/authentication/relay-token-verifier'
import { createStaleIfErrorJWKSet } from '../../../cloud/apps/relay/src/authentication/stale-if-error-jwks'
import type { RelayConfig } from '../../../cloud/apps/relay/src/config'
import { getOrcaCloudAuthConfig } from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-auth-config'
import { beginOrcaCloudPkceFlow } from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-pkce'
import {
  exchangeOrcaCloudAuthCode,
  refreshOrcaCloudCapabilities,
  refreshOrcaCloudSession,
  revokeOrcaCloudSession
} from '../../../src/main/orca-profiles/cloud-auth/profile-cloud-client'
import type { OrcaCloudSession } from '../../../src/main/orca-profiles/cloud-session/profile-cloud-session-store'
import type { E2EEKeypair } from '../../../src/main/runtime/rpc/server/pairing/e2ee-keypair'
import {
  deriveRelayHostId,
  exchangeRelayAuthorization
} from '../../../src/main/runtime/mobile-cloud-relay/director/relay-http-client'

const ISSUER = 'https://auth.forca.test'

// A session with nothing the server knows; only its fields' shapes matter.
const signedOutSession: OrcaCloudSession = {
  accessToken: 'fra_unknown',
  refreshToken: 'frr_unknown',
  expiresAt: 0,
  capabilities: { flags: {}, receivedAt: 0, refreshedAt: 0, refreshedAtSource: 'fallback' }
}

type Harness = {
  baseUrl: string
  close: () => Promise<void>
  dataDir: string
}

async function startService(extraEnv: Record<string, string> = {}): Promise<Harness> {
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
  const { port } = server.address() as AddressInfo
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

function macAuthConfig(baseUrl: string) {
  const result = getOrcaCloudAuthConfig(
    { ORCA_CLOUD_API_URL: baseUrl, ORCA_CLOUD_CLIENT_ID: 'forca-desktop' },
    false,
    false
  )
  if (!result.configured) {
    throw new Error(result.setupMessage)
  }
  return result.config
}

// What the relay would build from ORCA_RELAY_AUTH_ISSUER / ORCA_RELAY_JWKS_URL; the verifier reads
// only these three fields.
function relayVerifier(baseUrl: string) {
  const config = {
    authIssuer: ISSUER,
    authAudience: 'orca-relay',
    jwksUrl: `${baseUrl}/.well-known/jwks.json`
  } as RelayConfig
  return createRelayTokenVerifier(config, createStaleIfErrorJWKSet(new URL(config.jwksUrl)))
}

// Stands in for the browser: loads the page, submits the form, follows the redirect to the Mac.
async function approveInBrowser(
  authorizeUrl: string,
  options: { password?: string; decision?: 'approve' | 'deny' } = {}
): Promise<{ pageStatus: number; landed: Promise<Response> | null; html: string }> {
  const page = await fetch(authorizeUrl)
  const html = await page.text()
  const requestId = /name="request" value="([^"]+)"/.exec(html)?.[1]
  if (!requestId) {
    return { pageStatus: page.status, landed: null, html }
  }
  const form = new URLSearchParams({ request: requestId, decision: options.decision ?? 'approve' })
  if (options.password !== undefined) {
    form.set('password', options.password)
  }
  const action = new URL('/v1/desktop/auth/authorize', authorizeUrl)
  const answer = await fetch(action, { method: 'POST', body: form, redirect: 'manual' })
  if (answer.status !== 302) {
    return { pageStatus: answer.status, landed: null, html: await answer.text() }
  }
  const location = answer.headers.get('location') ?? ''
  // The Mac holds this tab open until the code exchange finishes, so do not wait on it here.
  return { pageStatus: answer.status, landed: fetch(location), html: '' }
}

function hostKeypair(): E2EEKeypair {
  const publicKey = new Uint8Array(randomBytes(32))
  return {
    publicKey,
    secretKey: new Uint8Array(randomBytes(32)),
    publicKeyB64: Buffer.from(publicKey).toString('base64')
  }
}

describe('relay-auth with one-click approval', () => {
  let service: Harness

  beforeAll(async () => {
    service = await startService()
  })
  afterAll(async () => {
    await service.close()
  })

  it('serves health and an ES256 key list', async () => {
    const health = await fetch(`${service.baseUrl}/health`)
    expect(await health.json()).toEqual({ ok: true })
    const jwks = (await (await fetch(`${service.baseUrl}/.well-known/jwks.json`)).json()) as {
      keys: Record<string, unknown>[]
    }
    expect(jwks.keys).toHaveLength(1)
    expect(jwks.keys[0]).toMatchObject({ kty: 'EC', crv: 'P-256', alg: 'ES256', use: 'sig' })
    expect(jwks.keys[0]).not.toHaveProperty('d')
  })

  it('runs the full Mac sign-in and hands out relay tokens the relay accepts', async () => {
    const config = macAuthConfig(service.baseUrl)
    let browser: Promise<{ pageStatus: number; landed: Promise<Response> | null }> | undefined
    const returned = await beginOrcaCloudPkceFlow(config, 'local-profile-1', {
      openBrowser: async (url) => {
        browser = approveInBrowser(url)
      }
    })
    expect(returned.redirectUri).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/auth\/callback$/)

    // authorize -> code -> session, through the Mac's own normalizer.
    const session = await exchangeOrcaCloudAuthCode(config, {
      ...returned,
      localProfileId: 'local-profile-1'
    })
    returned.respond({ status: 'connected' })
    const tab = await browser
    expect(tab?.pageStatus).toBe(302)
    expect((await tab?.landed)?.status).toBe(200)
    expect(session.capabilities.flags['relay.use']).toBe(true)
    expect(session.capabilities.refreshedAtSource).toBe('server')
    expect(session.cloud.userId).toBe('forca-owner')
    expect(session.expiresAt).toBeGreaterThan(Date.now())

    // A code works once.
    await expect(
      exchangeOrcaCloudAuthCode(config, { ...returned, localProfileId: 'local-profile-1' })
    ).rejects.toMatchObject({ statusCode: 400 })

    // session -> refresh, again through the Mac's normalizer.
    const stored: OrcaCloudSession = {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
      capabilities: session.capabilities
    }
    const refreshed = await refreshOrcaCloudSession(config, stored)
    expect(refreshed.accessToken).not.toBe(session.accessToken)
    expect(refreshed.refreshToken).not.toBe(session.refreshToken)
    expect(refreshed.cloud.cloudProfileId).toBe(session.cloud.cloudProfileId)

    // The old access token is gone; the new one reads capabilities with relay.use on.
    await expect(refreshOrcaCloudCapabilities(config, stored)).rejects.toMatchObject({
      statusCode: 401
    })
    const current: OrcaCloudSession = {
      ...stored,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken
    }
    const caps = await refreshOrcaCloudCapabilities(config, current)
    expect(caps.capabilities.flags['relay.use']).toBe(true)
    expect(caps.capabilities.refreshedAtSource).toBe('server')

    // relay-token, through the Mac's own client (its strict schema allows only the two keys).
    const keypair = hostKeypair()
    const raw = await fetch(config.relayTokenEndpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${refreshed.accessToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        relayHostId: deriveRelayHostId(keypair.publicKey),
        hostPublicKeyB64: keypair.publicKeyB64
      })
    })
    const rawBody = (await raw.json()) as Record<string, unknown>
    expect(Object.keys(rawBody).sort()).toEqual(['expiresAt', 'relayToken'])

    const authorization = await exchangeRelayAuthorization({
      endpoint: config.relayTokenEndpoint,
      accessToken: refreshed.accessToken,
      keypair: keypair,
      fetch: globalThis.fetch
    })
    expect(authorization.expiresAt).toBeGreaterThan(Date.now() + 4 * 60_000)
    expect(authorization.expiresAt).toBeLessThanOrEqual(Date.now() + 5 * 60_000)

    // The relay's own verifier, reading this service's key list over HTTP.
    const claims = await relayVerifier(service.baseUrl)(authorization.relayToken)
    expect(claims).toMatchObject({
      sub: 'forca-owner',
      prof: session.cloud.cloudProfileId,
      relayHostId: deriveRelayHostId(keypair.publicKey),
      purpose: 'host-control'
    })

    // logout ends the session.
    await revokeOrcaCloudSession(config, current)
    await expect(refreshOrcaCloudCapabilities(config, current)).rejects.toMatchObject({
      statusCode: 401
    })
  })

  it('refuses a relayHostId that does not match the key', async () => {
    const config = macAuthConfig(service.baseUrl)
    const session = await signIn(service.baseUrl)
    const keypair = hostKeypair()
    const other = hostKeypair()
    const response = await fetch(config.relayTokenEndpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        relayHostId: deriveRelayHostId(other.publicKey),
        hostPublicKeyB64: keypair.publicKeyB64
      })
    })
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: 'relay_host_id_mismatch' })
  })

  it('refuses a relay token without a valid sign-in', async () => {
    const keypair = hostKeypair()
    await expect(
      exchangeRelayAuthorization({
        endpoint: `${service.baseUrl}/v1/desktop/auth/relay-token`,
        accessToken: 'fra_not-a-real-token',
        keypair: keypair,
        fetch: globalThis.fetch
      })
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('a token signed by another key fails the relay verifier', async () => {
    const other = await startService()
    try {
      const session = await signIn(other.baseUrl)
      const keypair = hostKeypair()
      const authorization = await exchangeRelayAuthorization({
        endpoint: `${other.baseUrl}/v1/desktop/auth/relay-token`,
        accessToken: session.accessToken,
        keypair: keypair,
        fetch: globalThis.fetch
      })
      expect(await relayVerifier(service.baseUrl)(authorization.relayToken)).toBeNull()
    } finally {
      await other.close()
    }
  })

  it('tells the Mac a used refresh token is gone after the grace', async () => {
    const config = macAuthConfig(service.baseUrl)
    await expect(
      refreshOrcaCloudSession(config, { ...signedOutSession, refreshToken: 'frr_unknown' })
    ).rejects.toMatchObject({ statusCode: 401, errorCode: 'invalid_refresh_token' })
  })

  it('refuses a redirect that is not the Mac loopback callback', async () => {
    const url = new URL(`${service.baseUrl}/v1/desktop/auth/authorize`)
    url.searchParams.set('client_id', 'forca-desktop')
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('redirect_uri', 'https://evil.example/auth/callback')
    url.searchParams.set('code_challenge', 'a'.repeat(43))
    url.searchParams.set('code_challenge_method', 'S256')
    url.searchParams.set('state', 's')
    url.searchParams.set('nonce', 'n')
    url.searchParams.set('local_profile_id', 'p')
    const response = await fetch(url)
    expect(response.status).toBe(400)
  })
})

describe('relay-auth with an owner password', () => {
  let service: Harness

  beforeAll(async () => {
    service = await startService({ OWNER_PASSWORD: 'correct horse' })
  })
  afterAll(async () => {
    await service.close()
  })

  it('asks for the password and refuses a wrong one', async () => {
    const config = macAuthConfig(service.baseUrl)
    let browser: Promise<{ pageStatus: number; html: string }> | undefined
    const controller = new AbortController()
    const returned = beginOrcaCloudPkceFlow(config, 'local-profile-2', {
      signal: controller.signal,
      openBrowser: async (url) => {
        browser = approveInBrowser(url, { password: 'wrong' })
      }
    })
    returned.catch(() => {})
    await waitFor(() => browser !== undefined)
    const tab = await browser
    expect(tab?.pageStatus).toBe(401)
    expect(tab?.html).toContain('Wrong password.')
    expect(tab?.html).toContain('type="password"')
    controller.abort()
  })

  it('signs in with the right password', async () => {
    const session = await signIn(service.baseUrl, 'correct horse')
    expect(session.capabilities.flags['relay.use']).toBe(true)
  })
})

async function waitFor(check: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !check(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

async function signIn(baseUrl: string, password?: string) {
  const config = macAuthConfig(baseUrl)
  let browser: Promise<{ landed: Promise<Response> | null }> | undefined
  const returned = await beginOrcaCloudPkceFlow(config, 'local-profile-x', {
    openBrowser: async (url) => {
      browser = approveInBrowser(url, { password })
    }
  })
  const session = await exchangeOrcaCloudAuthCode(config, {
    ...returned,
    localProfileId: 'local-profile-x'
  })
  returned.respond({ status: 'connected' })
  await (
    await browser
  )?.landed
  return session
}
