import {
  ORCA_RELAY_SERVERS,
  OWN_RELAY_CLIENT_ID,
  RELAY_TOKEN_PATH,
  type RelayServerChoice
} from '../../../shared/fleet/relay-server'

// Forca fork (LOCAL-349). Kept free of Electron: the cloud auth config (also used by orcad and
// tests) reads it on every call.

let saved: RelayServerChoice | null = null

export function getSavedRelayServer(): RelayServerChoice | null {
  return saved
}

export function setSavedRelayServer(choice: RelayServerChoice | null): void {
  saved = choice
}

/** Launch settings that pick sign-in or relay servers; a saved choice replaces all of them. */
export function isRelayServerEnvKey(key: string): boolean {
  return key.startsWith('ORCA_CLOUD_') || key === 'ORCA_RELAY_URL'
}

/** The env the cloud auth config reads: unchanged with no saved choice, else that choice alone. */
export function withSavedRelayServer(
  env: NodeJS.ProcessEnv,
  choice: RelayServerChoice | null = saved
): NodeJS.ProcessEnv {
  if (!choice) {
    return env
  }
  const kept: NodeJS.ProcessEnv = {}
  for (const [key, value] of Object.entries(env)) {
    if (!isRelayServerEnvKey(key)) {
      kept[key] = value
    }
  }
  const choiceEnv: NodeJS.ProcessEnv =
    choice.kind === 'orca'
      ? {
          ORCA_CLOUD_API_URL: ORCA_RELAY_SERVERS.signInUrl,
          ORCA_CLOUD_CLIENT_ID: ORCA_RELAY_SERVERS.clientId,
          ORCA_RELAY_URL: ORCA_RELAY_SERVERS.relayUrl
        }
      : choice.kind === 'own'
        ? {
            ORCA_CLOUD_API_URL: choice.signInUrl,
            ORCA_CLOUD_CLIENT_ID: OWN_RELAY_CLIENT_ID,
            ORCA_RELAY_URL: choice.relayUrl
          }
        : {
            ORCA_CLOUD_API_URL: ORCA_RELAY_SERVERS.signInUrl,
            ORCA_CLOUD_CLIENT_ID: ORCA_RELAY_SERVERS.clientId,
            ORCA_CLOUD_RELAY_TOKEN_URL: `${choice.tokenUrl}${RELAY_TOKEN_PATH}`,
            ORCA_RELAY_URL: choice.relayUrl
          }
  return { ...kept, ...choiceEnv }
}
