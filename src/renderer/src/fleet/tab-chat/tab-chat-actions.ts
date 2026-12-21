// Forca fork: opening and closing the floating tab chat (✦ Ask button, ⌥Space), and folding a
// room's chat into it (fleet/plans/tab-chat.md, steps 2 and 3).
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { currentChatRoomView } from '../chat-rooms/chat-room-actions'
import type { ChatRoomView } from '../chat-rooms/chat-room-model'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { roomRootPaneNow } from '../chat-rooms/room-root'
import { startQuickChat } from '../chat-rooms/quick-chat/quick-chat-launch'
import { getChatTabOwner, useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { moveLooseTreeIntoChat } from '../chat-rooms/loose-tree-actions'
import { tabChatLaunchInputs } from '../../../../shared/fleet/tab-chat/tab-chat-choice-draft'
import { letItActPrompt } from './room-float-model'
import { getTabChatThread, useTabChat, type TabChatPane } from './tab-chat-store'
import { readTabChatContext, tabChatKind } from './tab-context-read'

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

/**
 * The room on screen in a workspace whose chat is folded into the floating window. A page room's
 * chat always floats there, over its parent (rooms-simplify.md step 6b).
 */
export function floatingRoom(worktreeId: string): ChatRoomView | null {
  const view = currentChatRoomView(worktreeId)
  return view &&
    (useChatRooms.getState().rooms[view.chat]?.floating || roomRootPaneNow(worktreeId, view))
    ? view
    : null
}

/** ⌥Space: opens the chat over the tab on screen, or closes it; in a folded room, shrinks the
 *  room's window to its pill and back. False when there is nothing to ask about. */
export function toggleTabChat(): boolean {
  const chat = useTabChat.getState()
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (worktreeId && floatingRoom(worktreeId)) {
    chat.setCollapsed(worktreeId, !chat.collapsed[worktreeId])
    return true
  }
  if (!chat.enabled) {
    // Turned off in Settings: ⌥Space reaches the tab instead.
    return false
  }
  const pane = activeTabChatPane(state)
  const tab = pane ? tabChatTabIn(state, pane) : null
  if (!pane || !tab) {
    if (chat.open?.worktreeId === worktreeId) {
      chat.close()
      return true
    }
    return false
  }
  if (chat.open?.tabId === tab.id) {
    chat.close()
  } else {
    chat.openFor({ ...pane, tabId: tab.id })
  }
  return true
}

/** The ✦ Ask button of a pane. */
export function toggleTabChatFor(pane: TabChatPane): void {
  const chat = useTabChat.getState()
  const room = floatingRoom(pane.worktreeId)
  if (
    room &&
    (room.right === pane.groupId || roomRootPaneNow(pane.worktreeId, room) === pane.groupId)
  ) {
    chat.setCollapsed(pane.worktreeId, !chat.collapsed[pane.worktreeId])
    return
  }
  const tab = tabChatTabIn(useAppStore.getState(), pane)
  if (!tab || chat.open?.tabId === tab.id) {
    chat.close()
  } else {
    chat.openFor({ ...pane, tabId: tab.id })
  }
}

/** Agent: the room's chat leaves its pane and floats over the room's tabs. */
export function foldRoomChat(view: ChatRoomView): void {
  const chat = useTabChat.getState()
  useChatRooms.getState().setFloating(view.chat, true)
  chat.setMode(view.worktreeId, 'agent')
  chat.setCollapsed(view.worktreeId, false)
  chat.close()
}

/** ⇱: the room's chat goes back to its pane on the left. Not in a page room: its parent is there. */
export function unfoldRoomChat(view: ChatRoomView): void {
  if (roomRootPaneNow(view.worktreeId, view)) {
    return
  }
  const chat = useTabChat.getState()
  useChatRooms.getState().setFloating(view.chat, false)
  chat.setMode(view.worktreeId, 'agent')
  chat.setCollapsed(view.worktreeId, false)
  chat.close()
}

/** Whether "Let it act" can start a chat for this tab: it must not belong to a chat already. */
export function canLetItAct(tab: Tab): boolean {
  return getChatTabOwner(tab.worktreeId, tab.id) === null
}

/**
 * "Let it act": a new agent chat whose first message holds the tab and the quick talk. The tab
 * becomes the chat's and the room's parent, on the left, with the chat floating over it.
 */
export async function letItAct(tab: Tab): Promise<void> {
  const thread = getTabChatThread(tab.id)
  const context = thread.contextOff ? null : await readTabChatContext(tab)
  startRoomAgentFor(tab, letItActPrompt(context, thread.turns))
}

/**
 * A new agent chat with this first message; it owns the tab and the views opened from it, becomes
 * a room with the tab as its parent on the left, and floats over it.
 * It runs the agent picked in the tab chat, with its model, effort, Fast and Ultracode.
 */
export function startRoomAgentFor(tab: Tab, text: string): void {
  const { choice } = useTabChat.getState()
  startQuickChat({
    worktreeId: tab.worktreeId,
    text,
    background: false,
    agent: choice.agent,
    launchInputs: tabChatLaunchInputs(choice),
    onStarted: (chat) => {
      useChatTabOwners.getState().link(tab.worktreeId, tab.id, chat, 'user')
      // Views opened from this one while it had no chat come along, as flat tabs of the room.
      moveLooseTreeIntoChat(tab.worktreeId, tab.id, chat)
      useChatRooms.getState().setLastTab(chat, tab.id)
      // The room started from this tab: its parent, the top row in the sidebar and the left of
      // the room (arrangeChatRoom puts it in its root pane).
      useChatRooms.getState().setRoot(chat, tab.id)
      useChatRooms.getState().setFloating(chat, true)
      const tabChat = useTabChat.getState()
      tabChat.setMode(tab.worktreeId, 'agent')
      tabChat.setCollapsed(tab.worktreeId, false)
      tabChat.close()
    }
  })
}
