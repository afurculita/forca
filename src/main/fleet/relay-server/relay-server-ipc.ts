import { ipcMain } from 'electron'
import {
  FLEET_RELAY_SERVER_CHANNELS,
  ORCA_RELAY_SERVERS,
  checkOwnRelayServers,
  type RelayServerChoice,
  type RelayServerSetResult,
  type RelayServerState,
  type RelayServersInUse
} from '../../../shared/fleet/relay-server'
import {
  getOrcaCloudAuthConfig,
  isPackagedOrcaBuild
} from '../../orca-profiles/cloud-auth/profile-cloud-auth-config'
import { isDeviceManaged } from '../../orca-profiles/managed-policy/managed-policy-state'
import { getCurrentOrcaProfileAuthStatus } from '../../orca-profiles/cloud-auth/profile-cloud-service'
import { getProfileUserDataPath } from '../../orca-profiles/profile-storage-paths'
import { broadcastOrcaProfileAuthStatusChanged } from '../../ipc/profiles/orca-profile-auth-status-broadcast'
import { startMainProcessRelayService } from '../../startup/cloud-startup/main-process-relay-startup'
import { mainProcessState as state } from '../../startup/main-process-state'
import { getSavedRelayServer, setSavedRelayServer } from './relay-server-choice'
import { parseRelayServerChoice, saveRelayServerChoice } from './relay-server-store'

// Forca fork (LOCAL-349): the Settings → Mobile "Relay server" switch.

function isManaged(): boolean {
  return isPackagedOrcaBuild() && isDeviceManaged()
}

function serversInUse(): RelayServersInUse | null {
  const auth = getOrcaCloudAuthConfig()
  if (!auth.configured) {
    return null
  }
  const signInUrl = auth.config.apiBaseUrl
  const relayUrl = auth.config.relayDirectorUrl
  const orca =
    signInUrl === ORCA_RELAY_SERVERS.signInUrl && relayUrl === ORCA_RELAY_SERVERS.relayUrl
  return { kind: orca ? 'orca' : 'own', signInUrl, relayUrl }
}

function relayServerState(): RelayServerState {
  const managed = isManaged()
  const saved = getSavedRelayServer()
  const fromLaunch = Boolean(
    process.env.ORCA_CLOUD_API_URL?.trim() || process.env.ORCA_RELAY_URL?.trim()
  )
  return {
    saved,
    inUse: serversInUse(),
    source: managed ? 'build' : saved ? 'saved' : fromLaunch ? 'launch' : 'build',
    managed,
    allowLoopbackHttp: !isPackagedOrcaBuild()
  }
}

function targetServers(choice: RelayServerChoice): { signInUrl: string; relayUrl: string } {
  return choice.kind === 'orca' ? ORCA_RELAY_SERVERS : choice
}

function isSignedIn(): boolean {
  const auth = getCurrentOrcaProfileAuthStatus(getProfileUserDataPath())
  return auth.state === 'connected' || auth.state === 'reconnect-required'
}

/** A new relay host reads the new servers; the old one keeps the config it was built with. */
function restartRelayHost(): void {
  const runtimeRpc = state.core.runtimeRpc
  const host = state.core.relayHost
  if (!runtimeRpc || !host) {
    return
  }
  host.stop()
  state.core.relayHost = null
  startMainProcessRelayService(runtimeRpc)
}

async function setRelayServer(input: unknown): Promise<RelayServerSetResult> {
  if (isManaged()) {
    return { ok: false, reason: 'managed' }
  }
  const parsed = parseRelayServerChoice(input)
  if (!parsed) {
    return { ok: false, reason: 'invalid', errors: { signInUrl: 'invalid', relayUrl: 'invalid' } }
  }
  let choice: RelayServerChoice = parsed
  if (parsed.kind === 'own') {
    const checked = checkOwnRelayServers(parsed.signInUrl, parsed.relayUrl, !isPackagedOrcaBuild())
    if (!checked.ok) {
      return { ok: false, reason: 'invalid', errors: checked.errors }
    }
    choice = checked.choice
  }
  const before = serversInUse()
  const target = targetServers(choice)
  const serversChange =
    before === null || before.signInUrl !== target.signInUrl || before.relayUrl !== target.relayUrl
  // Sign out while the old servers are still in use, so the revoke reaches the server that
  // issued the session; the other server cannot use it anyway.
  const signOut = serversChange && isSignedIn() && state.core.orcaAccount !== null
  if (signOut) {
    await state.core.orcaAccount?.signOut()
  }
  await saveRelayServerChoice(choice)
  setSavedRelayServer(choice)
  if (serversChange) {
    restartRelayHost()
  }
  broadcastOrcaProfileAuthStatusChanged()
  return { ok: true, state: relayServerState(), signedOut: signOut }
}

let pending: Promise<unknown> = Promise.resolve()

export function registerRelayServerIpc(): void {
  ipcMain.handle(FLEET_RELAY_SERVER_CHANNELS.get, () => relayServerState())
  ipcMain.handle(FLEET_RELAY_SERVER_CHANNELS.set, (_event, input: unknown) => {
    // One switch at a time: each signs out and restarts the relay host.
    const run = pending.then(() => setRelayServer(input))
    pending = run.catch(() => undefined)
    return run
  })
}
