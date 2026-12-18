import { useMemo } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { agentForTerminal } from '../new-tab/agent-links-model'
import { findTerminalTab } from '../dev-badge/dev-badge-model'
import { canRestartFromBadge } from '../dev-badge/dev-badge-actions'
import type { DevServerReadInfo } from './use-dev-server'

// Forca fork (LOCAL-255, fleet/plans/dev-pill.md): the Forca terminal a local server runs in, and
// whether the pill may restart it there (not while an agent drives that terminal).

export type ServerTerminal = { worktreeId: string; tabId: string }

export function useServerTerminal(info: DevServerReadInfo | null): {
  terminal: ServerTerminal | null
  restartPtyId: string | null
} {
  const ptyId = info?.ptyId ?? null
  const ptyWorktreeId = info?.ptyWorktreeId ?? null
  // A string, not an object: a new object on every store change would re-render forever.
  const terminalKey = useAppStoreFields(['ptyIdsByTabId', 'tabsByWorktree'], (state) => {
    const found =
      ptyId && ptyWorktreeId
        ? findTerminalTab(ptyId, ptyWorktreeId, state.ptyIdsByTabId, state.tabsByWorktree)
        : null
    return found ? found.tabId : null
  })
  const terminal = useMemo(
    () => (terminalKey && ptyWorktreeId ? { worktreeId: ptyWorktreeId, tabId: terminalKey } : null),
    [terminalKey, ptyWorktreeId]
  )
  const terminalAgent = useAppStoreFields(['ptyIdsByTabId', 'agentStatusByPaneKey'], (state) =>
    ptyId
      ? agentForTerminal({
          ptyId,
          ptyIdsByTabId: state.ptyIdsByTabId,
          statuses: state.agentStatusByPaneKey.values()
        })
      : null
  )
  const restartPtyId = canRestartFromBadge({ info, terminal, terminalAgent })
    ? (info?.ptyId ?? null)
    : null
  return { terminal, restartPtyId }
}
