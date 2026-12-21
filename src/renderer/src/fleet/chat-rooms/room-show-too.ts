import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { arrangeChatRoom, currentChatRoomView, moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { roomPartsFor, sayRoomPartBlocked, showTooBlockFor } from './room-parts'
import { showTab } from './room-show'
import type { ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { findTab } from './workspace-tabs'

// Forca fork (fleet/plans/simple-screens.md, "Inside a room"): "Show too" on a room's sidebar row,
// or ⌥-click on it, gives that tab its own new part at the end of the room's right side, as
// dragging it onto that side does. Up to three parts.

/** Splits the room's last part down and moves the tab into the new part, through main. */
function moveIntoNewPart(worktreeId: string, chat: ChatKey, tabId: string): void {
  const state = useAppStore.getState()
  const last = roomPartsFor(state, worktreeId, chat)?.parts.at(-1)
  const block = showTooBlockFor(state, worktreeId, chat, tabId)
  if (!last || block) {
    // After the room came back, the tab may already have a part of its own: just pick it.
    state.activateTab(tabId, { worktreeId })
    if (block) {
      sayRoomPartBlocked(block)
    }
    return
  }
  const groupId = state.createEmptySplitGroup(worktreeId, last, 'down', { activate: false })
  if (!groupId) {
    return
  }
  moveTabsToGroup(worktreeId, [{ tabId, groupId }], () => {
    useAppStore.getState().activateTab(tabId, { worktreeId })
    useAppStore.getState().focusGroup(worktreeId, groupId)
  })
}

/**
 * "Show too": the room comes on screen if it is not, then the tab gets its own new part, selected
 * there. When it cannot (three parts, or it is alone in its part), the tab just shows, and a
 * toast says why.
 */
export function showRoomTabToo(worktreeId: string, chatTabId: string, tabId: string): void {
  const state = useAppStore.getState()
  const chatTab = findTab(state, worktreeId, chatTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const block = chat ? showTooBlockFor(state, worktreeId, chat, tabId) : null
  if (!chat || block) {
    showTab(worktreeId, tabId)
    if (block) {
      sayRoomPartBlocked(block)
    }
    return
  }
  useChatRooms.getState().setTabsHidden(chat, false)
  if (state.activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  if (currentChatRoomView(worktreeId)?.chatTabId === chatTabId) {
    moveIntoNewPart(worktreeId, chat, tabId)
    return
  }
  // The room comes on screen first, as a plain row click brings it.
  arrangeChatRoom(worktreeId, chatTabId, { done: () => moveIntoNewPart(worktreeId, chat, tabId) })
}

/** ⌥-click on a room's row: "Show too". Other clicks, and clicks on the row's buttons, pass. */
export function showTooOnAltClick(
  event: React.MouseEvent,
  worktreeId: string,
  chatTabId: string,
  tabId: string
): void {
  const onRow =
    event.target instanceof Element && event.target.closest('[data-chat-room-tree-row]') !== null
  if (!event.altKey || !onRow) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  showRoomTabToo(worktreeId, chatTabId, tabId)
}
