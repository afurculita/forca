import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import {
  canStopWorkspacePort,
  killWorkspacePortForTarget,
  refreshWorkspacePortScanAfterStop
} from '@/lib/workspace-ports/workspace-port-actions'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { refreshWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-refresh'
import { browserUrlForPort } from '@/lib/workspace-ports/workspace-port-urls'
import { writePtyOrHoldDuringRelease } from '@/runtime/window-ownership/pty-ownership-release-hold'
import { useAppStore } from '@/store/index'
import type { FleetDevServerInfo } from '../../../../../shared/fleet/dev-server'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyAddress } from '../new-tab/new-tab-open'

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
const CTRL_C = '\x03'
// Up arrow, then Enter: the shell runs its last command again. The server was the job in front of
// that terminal, so the last command the shell ran is the one that started it.
const RUN_LAST_COMMAND = '\x1b[A\r'
const STOP_WAIT_MS = 6_000
const STOP_POLL_MS = 250
// A dev server takes a few seconds to listen again; scan twice so the badge comes back quickly.
const RESCAN_AFTER_MS = [2_000, 6_000]

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function scanLocalPorts(): void {
  void refreshWorkspacePortScanForTarget({
    runtimeTarget: LOCAL_TARGET,
    // Not a scan already running: it may predate the server.
    fresh: true,
    replaceWorkspacePortScans: useAppStore.getState().replaceWorkspacePortScans,
    getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey
  })
}

/**
 * Restart only reaches the server with Ctrl+C when it is the job in front of a Forca terminal.
 * Never in a terminal an agent runs in: Ctrl+C there would stop the agent, not the server.
 */
export function canRestartFromBadge(input: {
  info: FleetDevServerInfo | null
  terminal: { tabId: string } | null
  terminalAgent: string | null
}): boolean {
  return Boolean(
    input.info?.ptyId && input.info.foreground && input.terminal && !input.terminalAgent
  )
}

export function canStopFromBadge(port: WorkspacePort): boolean {
  return canStopWorkspacePort(port)
}

export async function restartDevServer(args: {
  ptyId: string
  pid: number
  port: number
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const api = window.api.fleet?.devServer
  if (!api) {
    return { ok: false, reason: translate('fleet.devBadge.unavailable', 'Not available here.') }
  }
  writePtyOrHoldDuringRelease(args.ptyId, CTRL_C, 'driving')
  const deadline = Date.now() + STOP_WAIT_MS
  let stopped = false
  while (Date.now() < deadline) {
    await delay(STOP_POLL_MS)
    if ((await api.info(args.pid)) === null) {
      stopped = true
      break
    }
  }
  if (!stopped) {
    return {
      ok: false,
      reason: translate(
        'fleet.devBadge.restartDidNotStop',
        'The server on :{{value}} did not stop, so it was not started again.',
        { value: args.port }
      )
    }
  }
  // Give the shell a moment to draw its prompt before the keys arrive.
  await delay(200)
  writePtyOrHoldDuringRelease(args.ptyId, RUN_LAST_COMMAND, 'driving')
  for (const ms of RESCAN_AFTER_MS) {
    window.setTimeout(scanLocalPorts, ms)
  }
  return { ok: true }
}

/** A fresh scan's stoppable listener on the same port number. */
async function currentListener(port: WorkspacePort): Promise<StoppablePort | null> {
  await refreshWorkspacePortScanForTarget({
    runtimeTarget: LOCAL_TARGET,
    // Not a scan already running: it may predate the server.
    fresh: true,
    replaceWorkspacePortScans: useAppStore.getState().replaceWorkspacePortScans,
    getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey
  })
  const ports =
    useAppStore.getState().workspacePortScansByKey[workspacePortScanKeyForTarget(LOCAL_TARGET)]
      ?.ports ?? []
  return ports.filter(canStopWorkspacePort).find((entry) => entry.port === port.port) ?? null
}

type StoppablePort = WorkspacePort & { kind: 'workspace'; pid: number }

function killListener(listener: StoppablePort): ReturnType<typeof killWorkspacePortForTarget> {
  return killWorkspacePortForTarget(LOCAL_TARGET, {
    repoId: listener.owner.repoId,
    pid: listener.pid,
    port: listener.port
  })
}

/** Stops the server on `port`. True when it stopped; a toast says what happened either way. */
export async function stopDevServer(port: WorkspacePort): Promise<boolean> {
  // Why: main stops a pid only while it still owns the port. After a restart the badge can hold
  // the old process for a few seconds; that try is refused, and a fresh scan finds the new one.
  // Trying the known pid first saves a full port scan, which is slow on a busy machine.
  let result = canStopWorkspacePort(port) ? await killListener(port) : null
  if (!result?.ok) {
    const listener = await currentListener(port)
    if (!listener) {
      toast.error(
        translate('fleet.devBadge.nothingToStop', 'Nothing is running on :{{value}} now.', {
          value: port.port
        })
      )
      return false
    }
    result = await killListener(listener)
  }
  if (!result.ok) {
    toast.error(result.reason)
    return false
  }
  toast.success(
    translate('fleet.devBadge.stopped', 'Stopped the server on :{{value}}', { value: port.port })
  )
  const state = useAppStore.getState()
  await refreshWorkspacePortScanAfterStop({
    runtimeTarget: LOCAL_TARGET,
    replaceWorkspacePortScans: state.replaceWorkspacePortScans,
    getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey,
    setWorkspacePortScanRefreshing: state.setWorkspacePortScanRefreshing
  })
  return true
}

export function copyDevServerAddress(port: WorkspacePort): void {
  copyAddress(browserUrlForPort(port))
}
