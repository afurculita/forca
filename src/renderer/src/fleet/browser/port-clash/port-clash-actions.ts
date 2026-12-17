import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { refreshWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-refresh'
import { writePtyOrHoldDuringRelease } from '@/runtime/window-ownership/pty-ownership-release-hold'
import { useAppStore } from '@/store/index'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { stopDevServer } from '../dev-badge/dev-badge-actions'

// Forca fork (LOCAL-260): what the port clash card does in the terminal whose server failed.
// The failed command is the shell's last one, so it is run again with the Up arrow, as the dev
// badge's Restart does (LOCAL-255). Only when the shell waits at its prompt.

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
// Ctrl+U clears anything half typed at the prompt (emacs and vi insert keys both).
const CLEAR_LINE = '\x15'
const UP = '\x1b[A'
const SHELL_SETTLE_MS = 300

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/** A fresh scan of this Mac's listening ports. */
export async function scanLocalPortsNow(): Promise<readonly WorkspacePort[]> {
  await refreshWorkspacePortScanForTarget({
    runtimeTarget: LOCAL_TARGET,
    // Upstream joins a scan already running unless asked; that one may miss the new holder.
    fresh: true,
    replaceWorkspacePortScans: useAppStore.getState().replaceWorkspacePortScans,
    getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey
  })
  return (
    useAppStore.getState().workspacePortScansByKey[workspacePortScanKeyForTarget(LOCAL_TARGET)]
      ?.ports ?? []
  )
}

async function shellWaits(ptyId: string): Promise<boolean> {
  return (await window.api.fleet?.devServer.shellIdle(ptyId)) === true
}

export type RunAgainResult = 'started' | 'busy'

/**
 * Sets `PORT` in the terminal's shell, then runs the command before that again. `PORT` stays set
 * in that terminal, so a later restart keeps the new port.
 */
export async function runAgainOnPort(ptyId: string, port: number): Promise<RunAgainResult> {
  if (!(await shellWaits(ptyId))) {
    return 'busy'
  }
  writePtyOrHoldDuringRelease(ptyId, `${CLEAR_LINE}export PORT=${port}\r`, 'driving')
  await delay(SHELL_SETTLE_MS)
  // Up twice: past the `export` line to the command that failed.
  writePtyOrHoldDuringRelease(ptyId, `${UP}${UP}\r`, 'driving')
  return 'started'
}

/** Stops the server on the port, then runs the failed command again on the same port. */
export async function stopHolderAndRetry(
  holder: WorkspacePort,
  ptyId: string
): Promise<'retried' | 'stopped' | 'failed'> {
  if (!(await stopDevServer(holder))) {
    return 'failed'
  }
  if (!(await shellWaits(ptyId))) {
    return 'stopped'
  }
  writePtyOrHoldDuringRelease(ptyId, `${CLEAR_LINE}${UP}\r`, 'driving')
  return 'retried'
}
