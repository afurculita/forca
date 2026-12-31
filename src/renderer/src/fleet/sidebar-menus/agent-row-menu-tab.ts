import type { AppState } from '@/store/types'
import type { TabReference } from '@/components/tab-bar/pane-actions/tab-reference'
import type { NativeChatTabSession } from '@/components/tab-bar/session-actions/tab-session-history-switch'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { LOCAL_EXECUTION_HOST_ID } from '#shared/execution-host/execution-host'

export type AgentRowMenuTab = {
  reference: TabReference
  localChat: { tab: { id: string; worktreeId: string }; nativeChat: NativeChatTabSession } | null
}

/** Forca fork: an agent row's tab plus, for a chat on this machine, what the fork's menu items need. */
export function fleetAgentRowMenuTab(
  state: AppState,
  worktreeId: string,
  reference: TabReference | null
): AgentRowMenuTab | null {
  if (!reference) {
    return null
  }
  if (reference.kind !== 'chat') {
    return { reference, localChat: null }
  }
  const chat = state.unifiedTabsByWorktree[worktreeId]?.find(
    (tab) => tab.id === reference.unifiedTabId
  )
  const local = chat && structuredAgentSessionOwnerForTab(state, chat) === LOCAL_EXECUTION_HOST_ID
  return {
    reference,
    localChat:
      chat && local
        ? {
            tab: { id: chat.id, worktreeId },
            nativeChat: { sessionId: chat.entityId, agent: chat.agentSessionAgent }
          }
        : null
  }
}
