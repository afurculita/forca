// Orca sign-in with our relay: Orca access tokens, checked against a fake Orca sign-in server.
import { createServer, type Server } from 'node:http'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createTokenCheck } from '../../artifacts-server/src/auth'
import {
  deriveRelayHostId,
  exchangeRelayAuthorization
} from '../../../src/main/runtime/mobile-cloud-relay/director/relay-http-client'
import { type Harness, hostKeypair, relayVerifier, startService } from './harness'

const ORCA_PROFILES: Record<string, { cloudProfileId: string; userId: string; email: string }> = {
  orca_allowed: { cloudProfileId: 'orca_prof_1', userId: 'orca_user_1', email: 'Me@Example.com' },
  orca_stranger: {
    cloudProfileId: 'orca_prof_2',
    userId: 'orca_user_2',
    email: 'other@example.com'
  }
}

type FakeOrca = { url: string; calls: () => number; close: () => Promise<void> }

// Answers the capabilities call the way Orca's sign-in server does.
async function startFakeOrca(): Promise<FakeOrca> {
  let calls = 0
  const server: Server = createServer((req, res) => {
    calls += 1
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1] ?? ''
    const profile = ORCA_PROFILES[token]
    res.setHeader('content-type', 'application/json')
    if (req.method !== 'POST' || req.url !== '/v1/desktop/auth/capabilities' || !profile) {
      res.writeHead(401).end(JSON.stringify({ error: 'invalid_access_token' }))
      return
    }
    res.writeHead(200).end(
      JSON.stringify({
        cloud: { ...profile, displayName: 'Orca person', linkedAt: 1 },
        organizations: [{ orgId: 'org_1', name: 'Orca org' }],
        capabilities: { flags: { 'relay.use': false, other: true }, refreshedAt: 5 }
      })
    )
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('expected a TCP address')
  }
  const { port } = address
  return {
    url: `http://127.0.0.1:${port}`,
    calls: () => calls,
    close: async () => {
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  }
}

async function postWith(url: string, token: string, body: unknown = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })
  const reply: unknown = await response.json()
  return { status: response.status, body: reply }
}

function relayTokenBody() {
  const keypair = hostKeypair()
  return {
    relayHostId: deriveRelayHostId(keypair.publicKey),
    hostPublicKeyB64: keypair.publicKeyB64
  }
}

describe('relay-auth with Orca access tokens', () => {
  let orca: FakeOrca
  let service: Harness

  beforeAll(async () => {
    orca = await startFakeOrca()
    service = await startService({
      ORCA_AUTH_URL: orca.url,
      ALLOWED_EMAILS: ' me@example.com , friend@example.com'
    })
  })
  afterAll(async () => {
    await service.close()
    await orca.close()
  })

  it('gives an allowed Orca account a relay token the relay accepts', async () => {
    const keypair = hostKeypair()
    const authorization = await exchangeRelayAuthorization({
      endpoint: `${service.baseUrl}/v1/desktop/auth/relay-token`,
      accessToken: 'orca_allowed',
      keypair,
      fetch: globalThis.fetch
    })
    const claims = await relayVerifier(service.baseUrl)(authorization.relayToken)
    expect(claims).toMatchObject({
      sub: 'orca_user_1',
      prof: 'orca_prof_1',
      relayHostId: deriveRelayHostId(keypair.publicKey),
      purpose: 'host-control'
    })
  })

  it('answers capabilities with the Orca profile and our own flags', async () => {
    const reply = await postWith(`${service.baseUrl}/v1/desktop/auth/capabilities`, 'orca_allowed')
    expect(reply.status).toBe(200)
    expect(reply.body).toEqual({
      cloud: {
        cloudProfileId: 'orca_prof_1',
        userId: 'orca_user_1',
        email: 'Me@Example.com',
        displayName: 'Orca person',
        linkedAt: 1
      },
      organizations: [],
      capabilities: { flags: { 'relay.use': true }, refreshedAt: expect.any(Number) }
    })
  })

  it('keeps the Artifacts server working: it reads the Orca profile id as the owner', async () => {
    const check = createTokenCheck(service.baseUrl)
    expect(await check('orca_allowed')).toBe('orca_prof_1')
    expect(await check('orca_stranger')).toBeNull()
    expect(await check('orca_unknown')).toBeNull()
  })

  it('asks Orca once a minute per token, not on every call', async () => {
    const before = orca.calls()
    await postWith(`${service.baseUrl}/v1/desktop/auth/capabilities`, 'orca_allowed')
    await postWith(`${service.baseUrl}/v1/desktop/auth/capabilities`, 'orca_allowed')
    expect(orca.calls()).toBe(before)
  })

  it('refuses an Orca account whose email is not on the list', async () => {
    const url = `${service.baseUrl}/v1/desktop/auth/relay-token`
    const reply = await postWith(url, 'orca_stranger', relayTokenBody())
    expect(reply).toEqual({ status: 403, body: { error: 'email_not_allowed' } })
  })

  it('refuses a token Orca does not know', async () => {
    const url = `${service.baseUrl}/v1/desktop/auth/relay-token`
    const reply = await postWith(url, 'orca_unknown', relayTokenBody())
    expect(reply).toEqual({ status: 401, body: { error: 'invalid_access_token' } })
  })

  it('never sends our own tokens to Orca', async () => {
    const before = orca.calls()
    const url = `${service.baseUrl}/v1/desktop/auth/capabilities`
    const reply = await postWith(url, 'fra_not-a-real-token')
    expect(reply).toEqual({ status: 401, body: { error: 'invalid_access_token' } })
    expect(orca.calls()).toBe(before)
  })

  it('keeps Orca tokens away from the routes that are only for our own sessions', async () => {
    const reply = await postWith(`${service.baseUrl}/v1/desktop/auth/logout`, 'orca_allowed')
    expect(reply).toEqual({ status: 401, body: { error: 'invalid_access_token' } })
  })
})

describe('relay-auth with Orca tokens and no allowed emails', () => {
  it('refuses every Orca token without asking Orca', async () => {
    const orca = await startFakeOrca()
    const service = await startService({ ORCA_AUTH_URL: orca.url })
    try {
      const url = `${service.baseUrl}/v1/desktop/auth/capabilities`
      const reply = await postWith(url, 'orca_allowed')
      expect(reply).toEqual({ status: 401, body: { error: 'invalid_access_token' } })
      expect(orca.calls()).toBe(0)
    } finally {
      await service.close()
      await orca.close()
    }
  })
})

describe('relay-auth when Orca cannot be reached', () => {
  it('says so with a 503, and the Artifacts server passes that on', async () => {
    const gone = await startFakeOrca()
    await gone.close()
    const service = await startService({
      ORCA_AUTH_URL: gone.url,
      ALLOWED_EMAILS: 'me@example.com'
    })
    try {
      const url = `${service.baseUrl}/v1/desktop/auth/relay-token`
      const reply = await postWith(url, 'orca_allowed', relayTokenBody())
      expect(reply).toEqual({ status: 503, body: { error: 'orca_unavailable' } })
      await expect(createTokenCheck(service.baseUrl)('orca_allowed')).rejects.toMatchObject({
        status: 503
      })
    } finally {
      await service.close()
    }
  })
})
