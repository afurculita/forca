import { useAppStore } from '@/store/index'
import { moveTabsToGroup, setChatRoomMode } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { findTab } from './workspace-tabs'

type TabPlace = { tabId: string; groupId: string; index: number }

// Window only: where a chat and its tabs sat before the offer made it a room, for Undo.
const placesBeforeRoom = new Map<
  ChatKey,
  { worktreeId: string; chatTabId: string | null; places: TabPlace[] }
>()

/** "Make it a room" from the offer: remembers where the chat and its tabs were, then moves them. */
export function makeChatRoomUndoable(
  worktreeId: string,
  chat: ChatKey,
  tabIds: readonly string[]
): void {
  const state = useAppStore.getState()
  const chatTab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
    (tab) => chatKeyForTab(tab) === chat
  )
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const places = [...(chatTab ? [chatTab.id] : []), ...tabIds].flatMap((tabId): TabPlace[] => {
    const groupId = findTab(state, worktreeId, tabId)?.groupId
    const index = groups.find((group) => group.id === groupId)?.tabOrder.indexOf(tabId) ?? -1
    return groupId && index !== -1 ? [{ tabId, groupId, index }] : []
  })
  placesBeforeRoom.set(chat, { worktreeId, chatTabId: chatTab?.id ?? null, places })
  setChatRoomMode(chat, true)
}

/**
 * Undo of "Make it a room": a chat again, with each tab back in its pane and place. A pane that
 * closed when its last tab left is gone; those tabs stay where the room put them.
 */
export function undoChatRoom(chat: ChatKey): void {
  const saved = placesBeforeRoom.get(chat)
  placesBeforeRoom.delete(chat)
  if (!saved) {
    setChatRoomMode(chat, false)
    return
  }
  const { worktreeId } = saved
  const rooms = useChatRooms.getState()
  const right = rooms.panes[worktreeId]?.right
  // Off first, so the watcher does not lay the room out again while its tabs move back.
  rooms.setOn(chat, false)
  rooms.setAllTabsFor(null)
  const state = useAppStore.getState()
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const moves = saved.places
    .filter((place) => {
      const tab = findTab(state, worktreeId, place.tabId)
      return tab && tab.groupId !== place.groupId && groups.some((g) => g.id === place.groupId)
    })
    // In place order, so each tab goes back at its old index among the ones already there.
    .sort((a, b) => a.index - b.index)
  moveTabsToGroup(worktreeId, moves, () => {
    if (saved.chatTabId) {
      useAppStore.getState().activateTab(saved.chatTabId, { worktreeId })
    }
    if (right) {
      // An empty right side goes; closeEmptyGroup keeps a pane that still has tabs.
      useAppStore.getState().closeEmptyGroup(worktreeId, right)
    }
  })
}
