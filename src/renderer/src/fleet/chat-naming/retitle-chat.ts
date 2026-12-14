// Forca fork: Re-title with AI, shared by the chat menus and the chat.retitle shortcut.
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { regenerateStructuredAgentSessionName } from '@/runtime/native-chat/naming/structured-agent-session-name-regeneration'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'

/** The host that owns the chat in a tab; null when the tab is gone. */
export function chatTabOwner(worktreeId: string, unifiedTabId: string): ExecutionHostId | null {
  const state = useAppStore.getState()
  const tab = state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === unifiedTabId)
  return tab ? structuredAgentSessionOwnerForTab(state, tab) : null
}

/** Asks the chat's host for a new AI title and says whether it started. */
export async function retitleChat(sessionId: string, host: ExecutionHostId | null): Promise<void> {
  const target = host ? structuredAgentSessionTargetForHost(host) : null
  const accepted = target ? await regenerateStructuredAgentSessionName(target, sessionId) : false
  if (accepted) {
    toast('Writing a new title…')
  } else {
    toast.error('Could not re-title this chat.')
  }
}

/** The active chat tab in a worktree, with its host; null when the active tab is not a chat. */
export function activeChatToRetitle(
  activeWorktreeId: string | null
): { sessionId: string; host: ExecutionHostId | null } | null {
  const state = useAppStore.getState()
  if (!activeWorktreeId || state.activeTabType !== 'agent-session') {
    return null
  }
  const tab = state.getActiveTab(activeWorktreeId)
  return tab?.contentType === 'agent-session'
    ? {
        sessionId: tab.entityId,
        host: structuredAgentSessionOwnerForTab(state, tab)
      }
    : null
}
