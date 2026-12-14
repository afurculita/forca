import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store'
import { regenerateStructuredAgentSessionName } from '@/runtime/native-chat/naming/structured-agent-session-name-regeneration'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'

const localHost = (): ExecutionHostId => LOCAL_EXECUTION_HOST_ID

/** The host that owns the chat in a tab; null when the tab is gone. */
export function chatTabOwner(worktreeId: string, unifiedTabId: string): ExecutionHostId | null {
  const state = useAppStore.getState()
  const tab = state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === unifiedTabId)
  return tab ? structuredAgentSessionOwnerForTab(state, tab) : null
}

/** Forca fork: asks AI for a new chat title, written from the whole conversation. */
export function RetitleWithAiMenuItem({
  sessionId,
  menuKind = 'dropdown',
  owner = localHost
}: {
  sessionId: string
  menuKind?: 'dropdown' | 'context'
  /** The chat's host, read when the item is picked. */
  owner?: () => ExecutionHostId | null
}): React.JSX.Element {
  const Item = menuKind === 'context' ? ContextMenuItem : DropdownMenuItem
  const retitle = async (): Promise<void> => {
    const host = owner()
    const target = host ? structuredAgentSessionTargetForHost(host) : null
    const accepted = target ? await regenerateStructuredAgentSessionName(target, sessionId) : false
    if (accepted) {
      toast('Writing a new title…')
    } else {
      toast.error('Could not re-title this chat.')
    }
  }
  return (
    <Item onSelect={() => void retitle()}>
      <Sparkles className="size-3.5 shrink-0" />
      Re-title with AI
    </Item>
  )
}
