import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { setGroupRatioThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { translate } from '@/i18n/i18n'
import { paneAllowedKinds, paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import {
  DEFAULT_ROOM_RATIO,
  canAdoptRoomPane,
  canTakeChatPane,
  chatSideTabIds,
  chatRoomView,
  chatSideView,
  clampRoomRatio,
  rightNeighbourLeaf,
  roomSplitPath,
  roomTabsInStripOrder,
  stepTabId,
  type ChatRoomPanes,
  type ChatRoomView
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { chatOpenTabIds, workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { dropTabLikeDrag, findOwnTab, findTab, whenTabsLand } from './workspace-tabs'

/** The room on screen in a workspace right now. */
export function currentChatRoomView(worktreeId: string): ChatRoomView | null {
  return chatRoomView(useAppStore.getState(), useChatRooms.getState(), worktreeId)
}

/** The room on screen in the workspace in view, for shortcuts. */
function activeChatRoomView(): ChatRoomView | null {
  const worktreeId = useAppStore.getState().activeWorktreeId
  return worktreeId ? currentChatRoomView(worktreeId) : null
}

/** The open tabs a chat owns, in the order its room's strip shows them. */
export function roomTabIds(worktreeId: string, chat: ChatKey, right: string): string[] {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const state = useAppStore.getState()
  const live = new Set((state.unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => tab.id))
  const ids = chatOpenTabIds(owners, chat).filter((id) => live.has(id))
  const group = state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === right)
  return roomTabsInStripOrder(group, ids)
}

/**
 * Moves tabs to a group the way a drag does: through main, which owns the layout. Calls `done`
 * once every tab is there (or the wait runs out).
 */
export function moveTabsToGroup(
  worktreeId: string,
  moves: readonly { tabId: string; groupId: string; index?: number }[],
  done: () => void
): void {
  const [move, ...rest] = moves
  if (!move) {
    done()
    return
  }
  // One at a time: moves sent together all land after the same last tab, so they come out reversed.
  dropTabLikeDrag(worktreeId, {
    kind: 'move',
    tabId: move.tabId,
    groupId: move.groupId,
    ...(move.index === undefined ? {} : { index: move.index })
  })
  // Wait for the group's order too: the next move is placed after its last tab.
  whenTabsLand(
    (state) =>
      findTab(state, worktreeId, move.tabId)?.groupId === move.groupId &&
      (state.groupsByWorktree[worktreeId] ?? []).some(
        (group) => group.id === move.groupId && group.tabOrder.includes(move.tabId)
      ),
    () => moveTabsToGroup(worktreeId, rest, done)
  )
}

function livePanes(state: AppState, worktreeId: string): ChatRoomPanes | null {
  const panes = useChatRooms.getState().panes[worktreeId]
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const has = (id: string): boolean => groups.some((group) => group.id === id)
  return panes && panes.left !== panes.right && has(panes.left) && has(panes.right) ? panes : null
}

/** Applies a room's saved width to its split. */
export function applyRoomRatio(worktreeId: string, chat: ChatKey, panes: ChatRoomPanes): void {
  const split = roomSplitPath(useAppStore.getState().layoutByWorktree[worktreeId], panes)
  const ratio = useChatRooms.getState().rooms[chat]?.ratio ?? DEFAULT_ROOM_RATIO
  if (split && Math.abs(split.ratio - ratio) > 0.001) {
    setGroupRatioThroughLayoutOwner(worktreeId, split.path, ratio)
  }
}

/**
 * Shows the side of the chat in the left room pane: its last-used tab on the right and, for a
 * room, its width and the chat focused. Called when another chat comes on screen there, so both
 * sides swap together.
 */
export function showChatRoomSide(worktreeId: string): void {
  const view = chatSideView(useAppStore.getState(), useChatRooms.getState(), worktreeId)
  if (!view) {
    return
  }
  const state = useAppStore.getState()
  const right = state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
  const ids = roomTabIds(worktreeId, view.chat, view.right).filter((id) =>
    right?.tabOrder.includes(id)
  )
  // With none of its own, a tab with no living owner (shown on every side) comes up.
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const shown = chatSideTabIds({
    order: right?.tabOrder ?? [],
    tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
    links: owners.links,
    shared: owners.shared,
    chat: view.chat
  })
  const last = useChatRooms.getState().rooms[view.chat]?.lastTabId
  const target = last && ids.includes(last) ? last : (ids.at(-1) ?? shown.at(-1) ?? null)
  if (target && right?.activeTabId !== target) {
    useAppStore.getState().activateTab(target, { worktreeId, recordFocus: false })
  }
  if (!view.room) {
    return
  }
  applyRoomRatio(worktreeId, view.chat, view)
  if (useAppStore.getState().activeGroupIdByWorktree[worktreeId] !== view.left) {
    useAppStore.getState().focusGroup(worktreeId, view.left)
  }
  // A room on screen fills the window; the person's other panes wait out of sight.
  useChatRooms.getState().setFilled(worktreeId, true)
}

/**
 * The two panes for a workspace's first room. The chat keeps its pane when that pane holds only
 * the room's own tabs and other chats (room or not), so a new room sits in the chat list instead
 * of a new split; else the person's other tabs stay there and the chat gets a new pane beside them.
 */
function newRoomPanes(
  state: AppState,
  worktreeId: string,
  chatTabId: string,
  chatGroupId: string,
  chat: ChatKey
): ChatRoomPanes | null {
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const owned = chatOpenTabIds(
    workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    chat
  )
  const isRoomsOwn = (tabId: string): boolean => {
    if (tabId === chatTabId || owned.includes(tabId)) {
      return true
    }
    // Any chat may share the left room pane: it is the chat list, and a room is one chat in it.
    const tab = findTab(state, worktreeId, tabId)
    return tab !== undefined && paneTabKindOf(tab.contentType, tab.viewMode) === 'chat'
  }
  const chatPane = groups.find((group) => group.id === chatGroupId)?.tabOrder ?? []
  if (!canTakeChatPane(chatPane, isRoomsOwn)) {
    const left = state.createEmptySplitGroup(worktreeId, chatGroupId, 'right', { activate: false })
    const right = left
      ? useAppStore.getState().createEmptySplitGroup(worktreeId, left, 'right', { activate: false })
      : null
    return left && right ? { left, right } : null
  }
  const neighbour = rightNeighbourLeaf(state.layoutByWorktree[worktreeId], chatGroupId)
  const neighbourTabs = groups.find((group) => group.id === neighbour)?.tabOrder ?? []
  // The person's own pane stays theirs; the room splits instead (an empty side says so).
  const right =
    neighbour && canAdoptRoomPane(neighbourTabs, paneAllowedKinds(neighbour) !== null, owned)
      ? neighbour
      : state.createEmptySplitGroup(worktreeId, chatGroupId, 'right', { activate: false })
  return right ? { left: chatGroupId, right } : null
}

/**
 * Lays a room out on real tab groups: the chat in the workspace's left room pane, and every open
 * tab it owns in the right pane. Makes the right pane when there is none yet.
 */
export function arrangeChatRoom(worktreeId: string, chatTabId: string): void {
  const state = useAppStore.getState()
  const chatTab = findTab(state, worktreeId, chatTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (!chatTab || !chat) {
    return
  }
  const panes =
    livePanes(state, worktreeId) ??
    newRoomPanes(state, worktreeId, chatTab.id, chatTab.groupId, chat)
  if (!panes) {
    return
  }
  useChatRooms.getState().setPanes(worktreeId, panes)
  const { left, right } = panes
  const groups = useAppStore.getState().groupsByWorktree[worktreeId] ?? []
  // A tab already in any pane of the room's right side (a split there too) stays put.
  const rightPanes = roomRightPanes(useAppStore.getState().layoutByWorktree[worktreeId], panes)
  const moves = [
    ...(chatTab.groupId === left ? [] : [{ tabId: chatTabId, groupId: left }]),
    ...roomTabIds(worktreeId, chat, right)
      .filter((id) => {
        const tab = findTab(useAppStore.getState(), worktreeId, id)
        // A kind the right pane refuses stays where it is instead of waiting on a move main refuses.
        return (
          tab !== undefined &&
          !rightPanes.includes(tab.groupId) &&
          paneTakesKind(groups, right, paneTabKindOf(tab.contentType, tab.viewMode))
        )
      })
      .map((tabId) => ({ tabId, groupId: right }))
  ]
  moveTabsToGroup(worktreeId, moves, () => {
    useAppStore.getState().activateTab(chatTabId, { worktreeId })
    showChatRoomSide(worktreeId)
  })
}

/**
 * Turns a chat into a room or back. On: its open tabs move to the right pane. Off: the tabs stay
 * where they are and the chip list shows them again. Step 4's prompt-box switch calls this too.
 */
export function setChatRoomMode(chat: ChatKey, on: boolean): void {
  const rooms = useChatRooms.getState()
  rooms.setOn(chat, on)
  const found = findOwnTab(
    useAppStore.getState().unifiedTabsByWorktree,
    (tab) => chatKeyForTab(tab) === chat
  )
  if (!on) {
    rooms.setAllTabsFor(null)
    const right = found ? rooms.panes[found.worktreeId]?.right : undefined
    if (found && right) {
      // An empty right side goes; closeEmptyGroup keeps a pane that still has tabs and tells main.
      useAppStore.getState().closeEmptyGroup(found.worktreeId, right)
    }
    return
  }
  if (found) {
    arrangeChatRoom(found.worktreeId, found.tab.id)
  }
}

/** "Make it a room" from inside a chat. */
export function openChatAsRoom(worktreeId: string, chatTabId: string): void {
  const tab = findTab(useAppStore.getState(), worktreeId, chatTabId)
  const chat = tab ? chatKeyForTab(tab) : null
  if (chat) {
    setChatRoomMode(chat, true)
  }
}

/** Shows a room's tab from the tree: the room comes on screen first when it is not. */
export function selectChatRoomTab(worktreeId: string, chatTabId: string, tabId: string): void {
  const state = useAppStore.getState()
  useChatRooms.getState().setAllTabsFor(null)
  if (state.activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  const view = currentChatRoomView(worktreeId)
  if (view?.chatTabId === chatTabId && findTab(state, worktreeId, tabId)?.groupId === view.right) {
    state.activateTab(tabId, { worktreeId })
    return
  }
  // The room comes on screen (or gathers its tabs) and then shows this tab, its last-used one.
  const chatTab = findTab(state, worktreeId, chatTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (chat) {
    useChatRooms.getState().setLastTab(chat, tabId)
    arrangeChatRoom(worktreeId, chatTabId)
  }
}

/** ⌃Tab and ⌃⇧Tab in a room step through its right side. False outside a room. */
export function stepFleetChatRoomTab(direction: 1 | -1): boolean {
  const view = activeChatRoomView()
  if (!view) {
    return false
  }
  const state = useAppStore.getState()
  const right = state.groupsByWorktree[view.worktreeId]?.find((group) => group.id === view.right)
  const next = stepTabId(
    roomTabIds(view.worktreeId, view.chat, view.right),
    right?.activeTabId ?? null,
    direction
  )
  if (next) {
    state.activateTab(next, { worktreeId: view.worktreeId })
  }
  return true
}

/** The tree shortcut: opens or closes the tree of the room on screen. False outside a room. */
export function toggleFleetChatRoomTree(): boolean {
  const view = activeChatRoomView()
  if (!view) {
    return false
  }
  const rooms = useChatRooms.getState()
  rooms.setTreeOpen(view.chat, rooms.rooms[view.chat]?.treeOpen === false)
  return true
}

/** "+" in a room: a new page or terminal in its right pane. The watcher makes it the room's. */
export function newChatRoomTab(worktreeId: string, kind: 'browser' | 'terminal'): void {
  const view = currentChatRoomView(worktreeId)
  if (!view) {
    return
  }
  useChatRooms.getState().setAllTabsFor(null)
  if (kind === 'terminal') {
    void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, view.right)
    return
  }
  void useAppStore
    .getState()
    .openNewBrowserTabInActiveWorkspace(view.right)
    .catch((error: unknown) => {
      toast.error(
        error instanceof Error
          ? error.message
          : translate('fleet.chatRooms.newPageFailed', 'Could not open a new page')
      )
    })
}

/** The divider seam: a room's split keeps the chat at 25–70% and saves each room's width. */
export function fleetChatRoomSplitRatio(worktreeId: string, nodePath: string, ratio: number) {
  const view = currentChatRoomView(worktreeId)
  const split = view
    ? roomSplitPath(useAppStore.getState().layoutByWorktree[worktreeId], view)
    : null
  if (!view || split?.path !== nodePath) {
    return ratio
  }
  const clamped = clampRoomRatio(ratio)
  useChatRooms.getState().setRatio(view.chat, clamped)
  return clamped
}

/** Double-click on the room's divider: back to the default width. */
export function resetChatRoomSplit(worktreeId: string): void {
  const view = currentChatRoomView(worktreeId)
  const split = view
    ? roomSplitPath(useAppStore.getState().layoutByWorktree[worktreeId], view)
    : null
  if (view && split) {
    useChatRooms.getState().setRatio(view.chat, DEFAULT_ROOM_RATIO)
    setGroupRatioThroughLayoutOwner(worktreeId, split.path, DEFAULT_ROOM_RATIO)
  }
}
