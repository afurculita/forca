// Forca fork: opening and closing the floating tab chat (✦ Ask button, ⌥Space).
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useTabChat, type TabChatPane } from './tab-chat-store'
import { tabChatKind } from './tab-context-read'

/** The tab active in a pane, when the floating chat covers it. */
export function tabChatTabIn(
  state: Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree'>,
  pane: TabChatPane
): Tab | null {
  const group = state.groupsByWorktree[pane.worktreeId]?.find((g) => g.id === pane.groupId)
  const tab = group?.activeTabId
    ? (state.unifiedTabsByWorktree[pane.worktreeId] ?? []).find((t) => t.id === group.activeTabId)
    : undefined
  return tab && tabChatKind(tab) ? tab : null
}

/** The pane to ask about: the focused one, or else (in a room, the chat's pane is focused) the
 *  first pane whose tab the chat covers. */
function activeTabChatPane(state: AppState): TabChatPane | null {
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return null
  }
  const focused = state.activeGroupIdByWorktree[worktreeId]
  if (focused && tabChatTabIn(state, { worktreeId, groupId: focused })) {
    return { worktreeId, groupId: focused }
  }
  const other = (state.groupsByWorktree[worktreeId] ?? []).find((group) =>
    tabChatTabIn(state, { worktreeId, groupId: group.id })
  )
  return other ? { worktreeId, groupId: other.id } : null
}

/** ⌥Space: opens the chat over the tab on screen, or closes it. False when there is nothing to
 *  ask about, so the key goes on to the tab. */
export function toggleTabChat(): boolean {
  const chat = useTabChat.getState()
  const pane = activeTabChatPane(useAppStore.getState())
  if (chat.open && (!pane || chat.open.worktreeId === pane.worktreeId)) {
    chat.close()
    return true
  }
  if (!pane) {
    return false
  }
  chat.openFor(pane)
  return true
}

export function toggleTabChatFor(pane: TabChatPane): void {
  const chat = useTabChat.getState()
  if (chat.open?.worktreeId === pane.worktreeId && chat.open.groupId === pane.groupId) {
    chat.close()
  } else {
    chat.openFor(pane)
  }
}
