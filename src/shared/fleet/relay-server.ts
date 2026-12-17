import { cleanCloudServiceOrigin, cleanCloudServiceUrl } from '../network/cloud-service-url'

// Forca fork (LOCAL-349): which servers mobile Relay uses, Orca's or the user's own
// (fleet/plans/self-hosted-relay.md, step 6). Sign-in and relay switch together: each relay
// only trusts tokens from its own sign-in server.

export const ORCA_RELAY_SERVERS = {
  signInUrl: 'https://login.onorca.dev',
  relayUrl: 'https://relay.onorca.dev',
  clientId: 'orca-desktop'
} as const

/** The client id our token service (fleet/relay-auth) expects. */
export const OWN_RELAY_CLIENT_ID = 'forca-desktop'

export type RelayServerChoice =
  | { kind: 'orca' }
  | { kind: 'own'; signInUrl: string; relayUrl: string }

export type RelayServersInUse = {
  kind: 'orca' | 'own'
  signInUrl: string
  relayUrl: string
}

export type RelayServerState = {
  saved: RelayServerChoice | null
  /** Null when this build has no sign-in server at all. */
  inUse: RelayServersInUse | null
  /** Where `inUse` comes from: the saved choice, launch settings (env), or the build. */
  source: 'saved' | 'launch' | 'build'
  /** Packaged and managed: the build pins Orca's servers and ignores any choice. */
  managed: boolean
  /** Unpackaged builds accept plain http on this computer, like the launch settings do. */
  allowLoopbackHttp: boolean
}

export type RelayServerAddressError = 'empty' | 'invalid' | 'not-https' | 'has-path'

export type RelayServerSetResult =
  /** `signedOut`: the servers changed, so any session was signed out. */
  | { ok: true; state: RelayServerState; signedOut: boolean }
  | {
      ok: false
      reason: 'invalid'
      errors: { signInUrl?: RelayServerAddressError; relayUrl?: RelayServerAddressError }
    }
  | { ok: false; reason: 'managed' }

export type FleetRelayServerApi = {
  get: () => Promise<RelayServerState>
  set: (choice: RelayServerChoice) => Promise<RelayServerSetResult>
}

export const FLEET_RELAY_SERVER_CHANNELS = {
  get: 'fleet:relayServer:get',
  set: 'fleet:relayServer:set'
} as const

export function checkRelayServerAddress(
  value: string,
  allowLoopbackHttp: boolean
): { ok: true; origin: string } | { ok: false; error: RelayServerAddressError } {
  const trimmed = value.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty' }
  }
  if (!URL.canParse(trimmed)) {
    return { ok: false, error: 'invalid' }
  }
  if (!cleanCloudServiceUrl(trimmed, allowLoopbackHttp)) {
    return { ok: false, error: 'not-https' }
  }
  const origin = cleanCloudServiceOrigin(trimmed, allowLoopbackHttp)
  return origin ? { ok: true, origin } : { ok: false, error: 'has-path' }
}

/** Checks both addresses of an own-server choice; the cleaned origins on success. */
export function checkOwnRelayServers(
  signInUrl: string,
  relayUrl: string,
  allowLoopbackHttp: boolean
):
  | { ok: true; choice: Extract<RelayServerChoice, { kind: 'own' }> }
  | {
      ok: false
      errors: { signInUrl?: RelayServerAddressError; relayUrl?: RelayServerAddressError }
    } {
  const signIn = checkRelayServerAddress(signInUrl, allowLoopbackHttp)
  const relay = checkRelayServerAddress(relayUrl, allowLoopbackHttp)
  if (signIn.ok && relay.ok) {
    return { ok: true, choice: { kind: 'own', signInUrl: signIn.origin, relayUrl: relay.origin } }
  }
  return {
    ok: false,
    errors: {
      ...(signIn.ok ? {} : { signInUrl: signIn.error }),
      ...(relay.ok ? {} : { relayUrl: relay.error })
    }
  }
}

export function sameRelayServerChoice(
  a: RelayServerChoice | null,
  b: RelayServerChoice | null
): boolean {
  if (a === null || b === null) {
    return a === b
  }
  if (a.kind === 'orca' || b.kind === 'orca') {
    return a.kind === b.kind
  }
  return a.signInUrl === b.signInUrl && a.relayUrl === b.relayUrl
}
