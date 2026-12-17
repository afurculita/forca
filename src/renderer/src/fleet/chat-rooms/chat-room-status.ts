import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { AgentStatusState } from '../../../../shared/agent-status/contracts/agent-status-types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

type StatusEntry = { paneKey: string; tabId?: string; state: AgentStatusState; updatedAt: number }

/** The newest agent state reported for a tab's panes (pane keys are `<tab id>:<leaf id>`). */
export function tabAgentState(
  statuses: ReadonlyMap<string, StatusEntry>,
  tab: Pick<Tab, 'id' | 'entityId'>
): AgentStatusState | null {
  return newestTabStatus(statuses, tab)?.state ?? null
}

/** The pane key of the agent that last reported in a tab, so its sidebar row can be found. */
export function tabAgentPaneKey(
  statuses: ReadonlyMap<string, StatusEntry>,
  tab: Pick<Tab, 'id' | 'entityId'>
): string | null {
  return newestTabStatus(statuses, tab)?.paneKey ?? null
}

function newestTabStatus(
  statuses: ReadonlyMap<string, StatusEntry>,
  tab: Pick<Tab, 'id' | 'entityId'>
): StatusEntry | null {
  let newest: StatusEntry | null = null
  for (const entry of statuses.values()) {
    const matches =
      entry.tabId === tab.id ||
      entry.paneKey.startsWith(`${tab.id}:`) ||
      entry.paneKey.startsWith(`${tab.entityId}:`)
    if (matches && (!newest || entry.updatedAt > newest.updatedAt)) {
      newest = entry
    }
  }
  return newest
}

/** The agent state of a chat tab, for the room's status dot. */
export function useTabAgentState(
  tab: Pick<Tab, 'id' | 'entityId'> | null
): AgentStatusState | null {
  return useAppStoreKey('agentStatusByPaneKey', (statuses) =>
    tab ? tabAgentState(statuses, tab) : null
  )
}

/**
 * The cheap "still running" signal for a room's tab: a page that is loading, or an agent at work
 * in a terminal. Terminals with no agent have no signal yet.
 */
export function useTabRunning(
  tab: Pick<Tab, 'id' | 'entityId' | 'contentType' | 'worktreeId'>
): boolean {
  return useAppStoreFields(['browserTabsByWorktree', 'agentStatusByPaneKey'], (state) => {
    if (tab.contentType === 'browser') {
      return (
        state.browserTabsByWorktree[tab.worktreeId]?.find((page) => page.id === tab.entityId)
          ?.loading === true
      )
    }
    return (
      tab.contentType === 'terminal' && tabAgentState(state.agentStatusByPaneKey, tab) === 'working'
    )
  })
}
