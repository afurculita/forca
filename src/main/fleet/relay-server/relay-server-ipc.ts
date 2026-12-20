import { ipcMain } from 'electron'
import {
  FLEET_RELAY_SERVER_CHANNELS,
  checkRelayServerChoice,
  relayServerKindOf,
  relayServersOf,
  type RelayServerSetResult,
  type RelayServerState,
  type RelayServersInUse
} from '../../../shared/fleet/relay-server'
import {
  getOrcaCloudAuthConfig,
  isPackagedOrcaBuild
} from '../../orca-profiles/cloud-auth/profile-cloud-auth-config'
import { isDeviceManaged } from '../../orca-profiles/managed-policy/managed-policy-state'
import { broadcastOrcaProfileAuthStatusChanged } from '../../ipc/profiles/orca-profile-auth-status-broadcast'
import { startMainProcessRelayService } from '../../startup/cloud-startup/main-process-relay-startup'
import { mainProcessState as state } from '../../startup/main-process-state'
import { getSavedRelayServer, setSavedRelayServer } from './relay-server-choice'
import {
  parseRelayServerChoice,
  saveRelayServerChoice,
  whenRelayServerChoiceLoaded
} from './relay-server-store'

// Forca fork (LOCAL-349): the Settings → Mobile "Relay server" switch.

function isManaged(): boolean {
  return isPackagedOrcaBuild() && isDeviceManaged()
}

function serversInUse(): RelayServersInUse | null {
  const auth = getOrcaCloudAuthConfig()
  if (!auth.configured) {
    return null
  }
  const servers = {
    signInUrl: auth.config.apiBaseUrl,
    relayUrl: auth.config.relayDirectorUrl,
    tokenUrl: new URL(auth.config.relayTokenEndpoint).origin
  }
  return { ...servers, kind: relayServerKindOf(servers) }
}

function relayServerState(): RelayServerState {
  const managed = isManaged()
  const saved = getSavedRelayServer()
  const fromLaunch = Boolean(
    process.env.ORCA_CLOUD_API_URL?.trim() ||
    process.env.ORCA_CLOUD_RELAY_TOKEN_URL?.trim() ||
    process.env.ORCA_RELAY_URL?.trim()
  )
  return {
    saved,
    inUse: serversInUse(),
    source: managed ? 'build' : saved ? 'saved' : fromLaunch ? 'launch' : 'build',
    managed,
    allowLoopbackHttp: !isPackagedOrcaBuild()
  }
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
  await whenRelayServerChoiceLoaded()
  if (isManaged()) {
    return { ok: false, reason: 'managed' }
  }
  const parsed = parseRelayServerChoice(input)
  if (!parsed) {
    return { ok: false, reason: 'invalid', errors: { signInUrl: 'invalid', relayUrl: 'invalid' } }
  }
  const checked = checkRelayServerChoice(parsed, !isPackagedOrcaBuild())
  if (!checked.ok) {
    return { ok: false, reason: 'invalid', errors: checked.errors }
  }
  const choice = checked.choice
  const before = serversInUse()
  const target = relayServersOf(choice)
  // A session belongs to the sign-in server that issued it, so only a new sign-in server signs
  // out. Sign out while the old servers are still in use, so the revoke reaches that server.
  // Signed out already, this only ends a sign-in still waiting in the browser.
  const signInChanges = before === null || before.signInUrl !== target.signInUrl
  const serversChange =
    signInChanges || before.relayUrl !== target.relayUrl || before.tokenUrl !== target.tokenUrl
  if (signInChanges) {
    await state.core.orcaAccount?.signOut()
  }
  await saveRelayServerChoice(choice)
  setSavedRelayServer(choice)
  if (serversChange) {
    restartRelayHost()
  }
  broadcastOrcaProfileAuthStatusChanged()
  return { ok: true, state: relayServerState(), signedOut: signInChanges }
}

let pending: Promise<unknown> = Promise.resolve()

export function registerRelayServerIpc(): void {
  ipcMain.handle(FLEET_RELAY_SERVER_CHANNELS.get, async () => {
    await whenRelayServerChoiceLoaded()
    return relayServerState()
  })
  ipcMain.handle(FLEET_RELAY_SERVER_CHANNELS.set, (_event, input: unknown) => {
    // One switch at a time: each signs out and restarts the relay host.
    const run = pending.then(() => setRelayServer(input))
    pending = run.catch(() => undefined)
    return run
  })
}
