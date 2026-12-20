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

/** Where the Mac asks for relay tokens, under a token service's address. */
export const RELAY_TOKEN_PATH = '/v1/desktop/auth/relay-token'

export type RelayServerChoice =
  | { kind: 'orca' }
  | { kind: 'own'; signInUrl: string; relayUrl: string }
  // Orca sign-in (so Orca's connector and push work) with our relay and token service
  // (fleet/plans/forca-cloud.md, 2026-12-20). The token service accepts Orca's sign-in.
  | { kind: 'orca-sign-in'; relayUrl: string; tokenUrl: string }

export type RelayServerKind = RelayServerChoice['kind']

/** The three servers a choice points at; `tokenUrl` is the relay token service's origin. */
export type RelayServers = { signInUrl: string; relayUrl: string; tokenUrl: string }

export type RelayServersInUse = RelayServers & { kind: RelayServerKind }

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

export type RelayServerField = 'signInUrl' | 'relayUrl' | 'tokenUrl'

export type RelayServerFieldErrors = Partial<Record<RelayServerField, RelayServerAddressError>>

export type RelayServerSetResult =
  /** `signedOut`: the servers changed, so any session was signed out. */
  | { ok: true; state: RelayServerState; signedOut: boolean }
  | { ok: false; reason: 'invalid'; errors: RelayServerFieldErrors }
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

/** Checks every typed address of a choice; the choice with cleaned origins on success. */
export function checkRelayServerChoice(
  choice: RelayServerChoice,
  allowLoopbackHttp: boolean
): { ok: true; choice: RelayServerChoice } | { ok: false; errors: RelayServerFieldErrors } {
  if (choice.kind === 'orca') {
    return { ok: true, choice }
  }
  const errors: RelayServerFieldErrors = {}
  const clean = (field: RelayServerField, value: string): string => {
    const checked = checkRelayServerAddress(value, allowLoopbackHttp)
    if (checked.ok) {
      return checked.origin
    }
    errors[field] = checked.error
    return value
  }
  const cleaned: RelayServerChoice =
    choice.kind === 'own'
      ? {
          kind: 'own',
          signInUrl: clean('signInUrl', choice.signInUrl),
          relayUrl: clean('relayUrl', choice.relayUrl)
        }
      : {
          kind: 'orca-sign-in',
          relayUrl: clean('relayUrl', choice.relayUrl),
          tokenUrl: clean('tokenUrl', choice.tokenUrl)
        }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, choice: cleaned }
}

/** The servers a choice points at. */
export function relayServersOf(choice: RelayServerChoice): RelayServers {
  if (choice.kind === 'orca') {
    const { signInUrl, relayUrl } = ORCA_RELAY_SERVERS
    return { signInUrl, relayUrl, tokenUrl: signInUrl }
  }
  if (choice.kind === 'own') {
    return { signInUrl: choice.signInUrl, relayUrl: choice.relayUrl, tokenUrl: choice.signInUrl }
  }
  return {
    signInUrl: ORCA_RELAY_SERVERS.signInUrl,
    relayUrl: choice.relayUrl,
    tokenUrl: choice.tokenUrl
  }
}

/** Which choice the servers in use look like: Orca sign-in with another relay is the third one. */
export function relayServerKindOf(servers: RelayServers): RelayServerKind {
  if (servers.signInUrl !== ORCA_RELAY_SERVERS.signInUrl) {
    return 'own'
  }
  return servers.relayUrl === ORCA_RELAY_SERVERS.relayUrl ? 'orca' : 'orca-sign-in'
}

export function sameRelayServerChoice(
  a: RelayServerChoice | null,
  b: RelayServerChoice | null
): boolean {
  if (a === null || b === null || a.kind !== b.kind) {
    return a === b
  }
  const x = relayServersOf(a)
  const y = relayServersOf(b)
  return x.signInUrl === y.signInUrl && x.relayUrl === y.relayUrl && x.tokenUrl === y.tokenUrl
}
