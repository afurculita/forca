import { describe, expect, it } from 'vitest'
import { usesOwnRelayTokenService } from './own-relay-entitlement'

describe('usesOwnRelayTokenService', () => {
  it('is true when relay tokens come from another server than sign-in', () => {
    expect(
      usesOwnRelayTokenService({
        apiBaseUrl: 'https://login.onorca.dev',
        relayTokenEndpoint: 'https://fleet-orca.example.ts.net:8443/v1/desktop/auth/relay-token'
      })
    ).toBe(true)
  })

  it('is false when the sign-in server also issues relay tokens', () => {
    expect(
      usesOwnRelayTokenService({
        apiBaseUrl: 'https://login.onorca.dev',
        relayTokenEndpoint: 'https://login.onorca.dev/v1/desktop/auth/relay-token'
      })
    ).toBe(false)
  })

  it('is false for addresses it cannot read', () => {
    expect(usesOwnRelayTokenService({ apiBaseUrl: '', relayTokenEndpoint: 'nope' })).toBe(false)
  })
})
