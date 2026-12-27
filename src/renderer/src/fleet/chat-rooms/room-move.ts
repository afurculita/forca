import { useAppStore } from '@/store/index'
import { sendLayoutApply } from '@/runtime/workspace-layout/commands/layout-apply-send'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { paneTakesKind, paneTabKindOf } from '../pane-tab-kinds/pane-tab-kinds'
import { chatSideView, isChatRoomOn } from './chat-room-model'
import { arrangeChatRoom, moveTabsToGroup, showChatRoomSide } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { useLooseTrees } from './loose-tree-store'
import {
  canMoveIntoChat,
  canMoveOutOfRoom,
  moveInPane,
  moveOutTarget,
  roomPaneIds,
  strayRoomTabs
} from './room-move-model'
import { roomRightPanes } from './room-right-panes'
import { isLooseTab } from './loose-tab-model'
import { isSharedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'
import { roomRootOf } from './room-root'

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
  useChatTabOwners.getState().link(worktreeId, tabId, chat, 'user')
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
            owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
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
 * panes leaves them for the person's own pane (made when there is none), so clicking it in Tabs
 * shows it alone, the same from every pane.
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
  // The room's right side then shows its own chat's last tab again.
  moveOutOfRoomPanes(worktreeId, [tabId], () => settleRoomAfterMoveOut(worktreeId))
}

/**
 * Every tab no open chat owns and no room shares that still sits in the room's panes moves to the
 * person's own pane: after its chat closed or was deleted, and once on start for older layouts.
 * Without a workspace, in every workspace with room panes.
 */
export function moveLooseTabsOutOfRoom(worktreeId?: string): void {
  if (worktreeId === undefined) {
    Object.keys(useChatRooms.getState().panes).forEach((id) => moveLooseTabsOutOfRoom(id))
    return
  }
  const state = useAppStore.getState()
  const panes = useChatRooms.getState().panes[worktreeId]
  if (!panes) {
    return
  }
  const room = roomPaneIds(state.layoutByWorktree[worktreeId], panes)
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const loose = tabs
    .filter((tab) => room.includes(tab.groupId))
    .filter((tab) =>
      isLooseTab({ tabId: tab.id, tabs, links: owners.links, shared: owners.shared })
    )
    .map((tab) => tab.id)
  if (loose.length > 0) {
    moveOutOfRoomPanes(worktreeId, loose, () => settleRoomAfterMoveOut(worktreeId))
  }
}

/**
 * A new Tabs tab that landed in the room's panes (the plain Start box opens in the focused pane)
 * moves to the person's own pane, and shows there unless it was opened in the background.
 */
export function moveNewTabOutOfRoom(worktreeId: string, tabId: string, select: boolean): void {
  const state = useAppStore.getState()
  const panes = useChatRooms.getState().panes[worktreeId]
  const groupId = findTab(state, worktreeId, tabId)?.groupId
  if (
    !panes ||
    !groupId ||
    !roomPaneIds(state.layoutByWorktree[worktreeId], panes).includes(groupId)
  ) {
    return
  }
  moveOutOfRoomPanes(worktreeId, [tabId], () => {
    settleRoomAfterMoveOut(worktreeId)
    if (select && findTab(useAppStore.getState(), worktreeId, tabId)?.groupId !== groupId) {
      useAppStore.getState().activateTab(tabId, { worktreeId })
    }
  })
}

/**
 * After tabs left the room's panes: its side shows its own last tab again. A right side they
 * emptied closes (main closes empty panes), so a room on the left gets its panes back.
 */
function settleRoomAfterMoveOut(worktreeId: string): void {
  const state = useAppStore.getState()
  const rooms = useChatRooms.getState()
  const panes = rooms.panes[worktreeId]
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const left = groups.find((group) => group.id === panes?.left)
  const chatTab = left?.activeTabId ? findTab(state, worktreeId, left.activeTabId) : undefined
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (chatTab && !groups.some((group) => group.id === panes?.right) && isChatRoomOn(rooms, chat)) {
    arrangeChatRoom(worktreeId, chatTab.id, { show: false })
    return
  }
  showChatRoomSide(worktreeId)
}

/** Moves the tabs among `tabIds` that sit in the room's panes to the person's own pane. */
function moveOutOfRoomPanes(worktreeId: string, tabIds: readonly string[], done: () => void): void {
  const state = useAppStore.getState()
  const panes = useChatRooms.getState().panes[worktreeId]
  const layout = state.layoutByWorktree[worktreeId]
  const room = panes ? roomPaneIds(layout, panes) : []
  const leaving = tabIds.filter((tabId) => {
    const groupId = findTab(state, worktreeId, tabId)?.groupId
    return groupId !== undefined && room.includes(groupId)
  })
  const target = leaving.length > 0 ? moveOutTarget(layout, panes) : null
  const moveTo = (groupId: string): void =>
    moveTabsToGroup(
      worktreeId,
      leaving.map((tabId) => ({ tabId, groupId })),
      done
    )
  if (!target) {
    done()
  } else if ('pane' in target) {
    moveTo(target.pane)
  } else {
    createPaneBesideBranch(worktreeId, target.beside, moveTo, done)
  }
}

/**
 * Asks main for a new empty pane on the right of the branch from `first` to `last` (the room's
 * split), outside it, then calls `made` with it. Upstream's split takes one pane only; main's
 * NewGroupSplit takes a branch. `failed` runs when main cannot (the tabs then stay).
 */
function createPaneBesideBranch(
  worktreeId: string,
  branch: { first: string; last: string },
  made: (groupId: string) => void,
  failed: () => void
): void {
  const groupId = createNonSecureContextUuid()
  const sent = sendLayoutApply(
    useAppStore.getState(),
    worktreeId,
    {
      type: 'createEmptyGroup',
      groupId,
      split: { besideGroupId: branch.first, besideLastGroupId: branch.last, direction: 'right' }
    },
    { apply: () => made(groupId), asToday: failed, refused: failed }
  )
  if (!sent) {
    failed()
  }
}

/**
 * When a room comes on screen, its own tabs outside its right side (left in the person's panes)
 * come to its main right pane, where the pane takes them. Its side is then picked again, so its
 * last tab can show.
 */
export function gatherRoomTabs(worktreeId: string): void {
  const state = useAppStore.getState()
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  if (!view?.room) {
    return
  }
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const stray = strayRoomTabs({
    tabs: tabs.map((tab) => ({
      id: tab.id,
      groupId: tab.groupId,
      chat: paneTabKindOf(tab.contentType, tab.viewMode) === 'chat'
    })),
    links: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links,
    chat: view.chat,
    rightPanes: roomRightPanes(state.layoutByWorktree[worktreeId], view)
  })
  // A page room's parent goes to its root pane instead (room-root.ts), not to the right pane.
  const root = roomRootOf(worktreeId, view.chat)
  const moves = tabs
    .filter(
      (tab) =>
        stray.includes(tab.id) &&
        tab.id !== root &&
        paneTakesKind(groups, view.right, paneTabKindOf(tab.contentType, tab.viewMode))
    )
    .map((tab) => ({ tabId: tab.id, groupId: view.right }))
  if (moves.length > 0) {
    moveTabsToGroup(worktreeId, moves, () => showChatRoomSide(worktreeId))
  }
}
