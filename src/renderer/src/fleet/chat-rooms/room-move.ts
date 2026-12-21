import { useAppStore } from '@/store/index'
import { paneTakesKind, paneTabKindOf } from '../pane-tab-kinds/pane-tab-kinds'
import { chatSideView } from './chat-room-model'
import { moveTabsToGroup, showChatRoomSide } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { useLooseTrees } from './loose-tree-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { canMoveIntoChat, canMoveOutOfRoom, moveInPane, moveOutPane } from './room-move-model'
import { isSharedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'

// Forca fork (FOR-450, fleet/plans/simple-screens.md "Moving things into and out of a room"): the
// person's sidebar moves (drag a row onto a chat or onto Tabs, "Move to chat…", "Move out of
// room"). Only the sidebar calls these; the CLI and agents have no way in.

/** Whether the person may move this tab into `chat`'s room now. */
export function canMoveTabIntoChat(worktreeId: string, tabId: string, chat: ChatKey): boolean {
  return canMoveIntoChat({
    tabs: useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? [],
    owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    rooms: useChatRooms.getState(),
    tabId,
    chat
  })
}

/** Whether the tab sits in a room now, so it can move out to the person. */
export function canMoveTabOutOfRoom(worktreeId: string, tabId: string): boolean {
  return canMoveOutOfRoom(
    workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    tabId
  )
}

/**
 * Makes a tab part of `chat`'s room. Its row moves under the chat; when the room is laid out, the
 * tab moves to the end of the room's first right-side part, or `pane` when it takes the tab
 * (through main, as a drag does).
 */
export function moveTabIntoChat(
  worktreeId: string,
  tabId: string,
  chat: ChatKey,
  pane?: string
): void {
  if (!canMoveTabIntoChat(worktreeId, tabId, chat)) {
    return
  }
  // It leaves the Tabs list's tree; anything opened from it there moves up.
  useLooseTrees.getState().drop(worktreeId, tabId)
  useChatTabOwners.getState().link(worktreeId, tabId, chat, 'user', { from: null })
  const state = useAppStore.getState()
  const tab = findTab(state, worktreeId, tabId)
  if (!tab) {
    return
  }
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const kind = paneTabKindOf(tab.contentType, tab.viewMode)
  const target =
    pane && paneTakesKind(groups, pane, kind)
      ? pane
      : moveInPane(
          {
            worktreeId,
            groups,
            tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
            layout: state.layoutByWorktree[worktreeId],
            rooms: useChatRooms.getState(),
            roomOwnPanes: useRoomOwnPanes.getState().byRoom,
            takesKind: (groupId) => paneTakesKind(groups, groupId, kind)
          },
          chat,
          tab
        )
  if (!target) {
    return
  }
  moveTabsToGroup(worktreeId, [{ tabId, groupId: target }], () => {
    // The room on screen is this chat's: the tab shows there. Another chat's keeps its own tab.
    const side = chatSideView(useAppStore.getState(), useChatRooms.getState(), worktreeId)
    if (side?.chat === chat) {
      useAppStore.getState().activateTab(tabId, { worktreeId, recordFocus: false })
    } else {
      showChatRoomSide(worktreeId)
    }
  })
}

/**
 * Takes a tab out of its room: it is the person's now and lists under Tabs. A tab on the room's
 * panes moves to the person's own pane (through main). With no such pane it stays where it is.
 */
export function moveTabOutOfRoom(worktreeId: string, tabId: string): void {
  const owners = useChatTabOwners.getState()
  const mine = workspaceOwners(owners.byWorkspace, worktreeId)
  if (!canMoveOutOfRoom(mine, tabId)) {
    return
  }
  if (isSharedTab(mine, tabId)) {
    owners.unshare(worktreeId, tabId)
  } else {
    owners.release(worktreeId, tabId)
  }
  const state = useAppStore.getState()
  const tab = findTab(state, worktreeId, tabId)
  const target = tab
    ? moveOutPane(
        state.layoutByWorktree[worktreeId],
        useChatRooms.getState().panes[worktreeId],
        tab.groupId
      )
    : null
  if (!target) {
    return
  }
  // The room's right side then shows its own chat's last tab again.
  moveTabsToGroup(worktreeId, [{ tabId, groupId: target }], () => showChatRoomSide(worktreeId))
}
