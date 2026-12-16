import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { startRememberedDevServer, type DevServerStartResult } from '../dev-badge/dev-server-start'
import { scanLocalPortsNow } from '../port-clash/port-clash-actions'
import type { DevServerPlan } from './use-dev-server-plan'

// Forca fork (LOCAL-261): starts a workspace's dev server in a terminal there, without taking
// focus, then waits for its port to show up so the page can open.

const WAIT_MS = 90_000
const SCAN_EVERY_MS = 2_000

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function ownedBy(worktreeId: string, ports: readonly WorkspacePort[]): WorkspacePort[] {
  return ports.filter(
    (port) =>
      port.kind === 'workspace' &&
      port.owner.worktreeId === worktreeId &&
      port.processName !== 'Electron'
  )
}

export type DevServerStarted = {
  result: DevServerStartResult
  /** Resolves with the server's port once it listens, or null when none did in time. */
  ready: Promise<WorkspacePort | null>
}

/**
 * Runs the plan's command (its old terminal when idle, else a new background terminal) and
 * watches the port scan for a new listener from that workspace. `isCancelled` stops the watch.
 */
export async function startDevServer(
  plan: DevServerPlan,
  isCancelled: () => boolean = () => false
): Promise<DevServerStarted> {
  const worktreeId = plan.entry.worktreeId
  const before = new Set(ownedBy(worktreeId, await scanLocalPortsNow()).map((port) => port.port))
  const result = await startRememberedDevServer(plan.entry)
  if (result === 'failed') {
    return { result, ready: Promise.resolve(null) }
  }
  const ready = (async (): Promise<WorkspacePort | null> => {
    const deadline = Date.now() + WAIT_MS
    while (Date.now() < deadline && !isCancelled()) {
      await delay(SCAN_EVERY_MS)
      const fresh = ownedBy(worktreeId, await scanLocalPortsNow()).filter(
        (port) => !before.has(port.port)
      )
      const found = fresh.find((port) => port.port === plan.port) ?? fresh[0]
      if (found) {
        return found
      }
    }
    return null
  })()
  return { result, ready }
}
