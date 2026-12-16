import { persistAgentLaunchTabOrder } from '@/lib/agent-session/launch/pane/launch-agent-tab-order'
import { writePtyOrHoldDuringRelease } from '@/runtime/window-ownership/pty-ownership-release-hold'
import { useAppStore } from '@/store/index'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { findTerminalTab } from './dev-badge-model'
import type { RememberedDevServer } from './dev-server-memory'

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`
}

/** Where Start ran the command: the server's old terminal, a new one, or nowhere. */
export type DevServerStartResult = 'same-terminal' | 'new-terminal' | 'failed'

/**
 * Runs the remembered command again. Its old terminal is reused when that tab is still open and
 * its shell waits at the prompt; otherwise a new terminal opens in the same workspace and folder,
 * without taking the page off screen.
 */
export async function startRememberedDevServer(
  entry: RememberedDevServer
): Promise<DevServerStartResult> {
  const state = useAppStore.getState()
  const oldTab = entry.ptyId
    ? findTerminalTab(entry.ptyId, entry.worktreeId, state.ptyIdsByTabId, state.tabsByWorktree)
    : null
  const idle =
    oldTab && entry.ptyId ? await window.api.fleet?.devServer.shellIdle(entry.ptyId) : null
  if (oldTab && entry.ptyId && idle === true) {
    const cd = entry.cwd ? `cd ${shellQuote(entry.cwd)} && ` : ''
    writePtyOrHoldDuringRelease(entry.ptyId, `${cd}${entry.command}\r`, 'driving')
    return 'same-terminal'
  }
  if (!findKnownWorktreeById(state, entry.worktreeId)) {
    return 'failed'
  }
  const tab = state.createTab(entry.worktreeId, undefined, undefined, {
    activate: false,
    pendingStartup: { command: entry.command },
    ...(entry.cwd ? { initialCwd: entry.cwd } : {})
  })
  persistAgentLaunchTabOrder(entry.worktreeId, tab.id)
  return 'new-terminal'
}
