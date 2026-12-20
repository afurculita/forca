import { afterEach, describe, expect, it } from 'vitest'
import { getOrcaCloudAuthConfig } from '../../orca-profiles/cloud-auth/profile-cloud-auth-config'
import {
  checkRelayServerAddress,
  checkRelayServerChoice,
  relayServerKindOf,
  sameRelayServerChoice
} from '../../../shared/fleet/relay-server'
import { setSavedRelayServer, withSavedRelayServer } from './relay-server-choice'

const launchEnv: NodeJS.ProcessEnv = {
  ORCA_CLOUD_API_URL: 'https://launch-sign-in.example.com',
  ORCA_CLOUD_CLIENT_ID: 'launch-client',
  ORCA_CLOUD_RELAY_TOKEN_URL: 'https://tokens.example.com/relay-token',
  ORCA_RELAY_URL: 'https://launch-relay.example.com'
}

function servers(env: NodeJS.ProcessEnv, packaged: boolean, managed: boolean) {
  const state = getOrcaCloudAuthConfig(env, packaged, managed)
  if (!state.configured) {
    return null
  }
  const { apiBaseUrl, clientId, relayDirectorUrl, relayTokenEndpoint } = state.config
  return { apiBaseUrl, clientId, relayDirectorUrl, relayTokenEndpoint }
}

describe('Settings relay server choice', () => {
  afterEach(() => setSavedRelayServer(null))

  it('leaves launch settings alone until a choice is saved', () => {
    expect(servers(launchEnv, false, false)).toEqual({
      apiBaseUrl: 'https://launch-sign-in.example.com',
      clientId: 'launch-client',
      relayDirectorUrl: 'https://launch-relay.example.com',
      relayTokenEndpoint: 'https://tokens.example.com/relay-token'
    })
  })

  it('an own-server choice replaces every launch server, including split endpoints', () => {
    setSavedRelayServer({
      kind: 'own',
      signInUrl: 'https://sign-in.example.com',
      relayUrl: 'https://relay.example.com'
    })
    expect(servers(launchEnv, true, false)).toEqual({
      apiBaseUrl: 'https://sign-in.example.com',
      clientId: 'forca-desktop',
      relayDirectorUrl: 'https://relay.example.com',
      relayTokenEndpoint: 'https://sign-in.example.com/v1/desktop/auth/relay-token'
    })
  })

  it('an Orca choice gives Orca servers even in a source build with launch settings', () => {
    setSavedRelayServer({ kind: 'orca' })
    expect(servers(launchEnv, false, false)).toEqual({
      apiBaseUrl: 'https://login.onorca.dev',
      clientId: 'orca-desktop',
      relayDirectorUrl: 'https://relay.onorca.dev',
      relayTokenEndpoint: 'https://login.onorca.dev/v1/desktop/auth/relay-token'
    })
  })

  it('Orca sign-in with my relay signs in with Orca and gets relay tokens from my service', () => {
    const choice = {
      kind: 'orca-sign-in',
      relayUrl: 'https://relay.example.com',
      tokenUrl: 'https://tokens.example.com:8443'
    } as const
    const env = withSavedRelayServer(
      { ...launchEnv, ORCA_CLOUD_AUTH_URL: 'x', OTHER: 'kept' },
      choice
    )
    expect(env).toEqual({
      OTHER: 'kept',
      ORCA_CLOUD_API_URL: 'https://login.onorca.dev',
      ORCA_CLOUD_CLIENT_ID: 'orca-desktop',
      ORCA_CLOUD_RELAY_TOKEN_URL: 'https://tokens.example.com:8443/v1/desktop/auth/relay-token',
      ORCA_RELAY_URL: 'https://relay.example.com'
    })
    setSavedRelayServer(choice)
    const auth = getOrcaCloudAuthConfig(launchEnv, true, false)
    expect(auth.configured && auth.config).toMatchObject({
      apiBaseUrl: 'https://login.onorca.dev',
      clientId: 'orca-desktop',
      relayDirectorUrl: 'https://relay.example.com',
      relayTokenEndpoint: 'https://tokens.example.com:8443/v1/desktop/auth/relay-token',
      // The connector token still comes from Orca: that is why this mode exists.
      connectorTokenEndpoint: 'https://login.onorca.dev/v1/desktop/auth/connector-token'
    })
  })

  it('tells the three choices apart from the servers in use', () => {
    const orca = 'https://login.onorca.dev'
    const tokenUrl = 'https://tokens.example.com'
    expect(
      relayServerKindOf({ signInUrl: orca, relayUrl: 'https://relay.onorca.dev', tokenUrl: orca })
    ).toBe('orca')
    expect(
      relayServerKindOf({ signInUrl: orca, relayUrl: 'https://relay.example.com', tokenUrl })
    ).toBe('orca-sign-in')
    expect(
      relayServerKindOf({
        signInUrl: 'https://sign-in.example.com',
        relayUrl: 'https://relay.example.com',
        tokenUrl
      })
    ).toBe('own')
  })

  it('compares choices by kind and addresses', () => {
    const a = {
      kind: 'orca-sign-in',
      relayUrl: 'https://r.example.com',
      tokenUrl: 'https://t.example.com'
    } as const
    expect(sameRelayServerChoice(a, { ...a })).toBe(true)
    expect(sameRelayServerChoice(a, { ...a, tokenUrl: 'https://u.example.com' })).toBe(false)
    expect(sameRelayServerChoice(a, { kind: 'orca' })).toBe(false)
    expect(sameRelayServerChoice({ kind: 'orca' }, { kind: 'orca' })).toBe(true)
    expect(sameRelayServerChoice(null, null)).toBe(true)
    expect(sameRelayServerChoice(null, a)).toBe(false)
  })

  it('checks each typed address of a choice and cleans it', () => {
    expect(
      checkRelayServerChoice(
        {
          kind: 'orca-sign-in',
          relayUrl: ' https://r.example.com/ ',
          tokenUrl: 'https://t.example.com/x'
        },
        false
      )
    ).toEqual({ ok: false, errors: { tokenUrl: 'has-path' } })
    expect(
      checkRelayServerChoice(
        {
          kind: 'orca-sign-in',
          relayUrl: ' https://r.example.com/ ',
          tokenUrl: 'https://t.example.com:8443'
        },
        false
      )
    ).toEqual({
      ok: true,
      choice: {
        kind: 'orca-sign-in',
        relayUrl: 'https://r.example.com',
        tokenUrl: 'https://t.example.com:8443'
      }
    })
    expect(
      checkRelayServerChoice(
        { kind: 'own', signInUrl: '', relayUrl: 'http://x.example.com' },
        false
      )
    ).toEqual({ ok: false, errors: { signInUrl: 'empty', relayUrl: 'not-https' } })
  })

  it('a packaged managed build ignores the saved choice', () => {
    setSavedRelayServer({
      kind: 'own',
      signInUrl: 'https://sign-in.example.com',
      relayUrl: 'https://relay.example.com'
    })
    expect(servers(launchEnv, true, true)?.relayDirectorUrl).toBe('https://relay.onorca.dev')
    expect(servers(launchEnv, true, true)?.apiBaseUrl).toBe('https://login.onorca.dev')
  })

  it('accepts only https origins, and loopback http only in source builds', () => {
    expect(checkRelayServerAddress(' https://relay.example.com/ ', false)).toEqual({
      ok: true,
      origin: 'https://relay.example.com'
    })
    expect(checkRelayServerAddress('http://relay.example.com', true)).toEqual({
      ok: false,
      error: 'not-https'
    })
    expect(checkRelayServerAddress('http://127.0.0.1:8080', false)).toEqual({
      ok: false,
      error: 'not-https'
    })
    expect(checkRelayServerAddress('http://127.0.0.1:8080', true)).toEqual({
      ok: true,
      origin: 'http://127.0.0.1:8080'
    })
    expect(checkRelayServerAddress('https://relay.example.com/v1', false)).toEqual({
      ok: false,
      error: 'has-path'
    })
    expect(checkRelayServerAddress('relay.example.com', false)).toEqual({
      ok: false,
      error: 'invalid'
    })
    expect(checkRelayServerAddress('  ', false)).toEqual({ ok: false, error: 'empty' })
  })
})
