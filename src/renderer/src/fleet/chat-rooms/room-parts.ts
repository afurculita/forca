import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import type { AppState } from '@/store/types'
import { chatSideTabIds, chatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomSplitAllowed, showTooBlock, type ShowTooBlock } from './room-parts-model'
import { roomHiddenPaneIds, roomRightPanes } from './room-right-panes'
import { roomRootPaneNow } from './room-root'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

type PartsState = Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree'>

/**
 * Forca fork (fleet/plans/simple-screens.md, build step 3): the parts of a room's right side, first
 * to last, and the workspace's left room pane. Parts with nothing for this room are left out; a
 * lower part ⌘J hid still counts. Null while the workspace has no room panes.
 */
export function roomPartsFor(
  state: PartsState,
  worktreeId: string,
  chat: ChatKey
): { left: string; parts: string[]; root: string | null } | null {
  const panes = useChatRooms.getState().panes[worktreeId]
  if (!panes) {
    return null
  }
  const layout = state.layoutByWorktree[worktreeId]
  const view = { chat, left: panes.left, right: panes.right }
  const hidden = roomHiddenPaneIds({
    layout,
    view,
    tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
    owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  })
  // A page room's parent is its left, not a part (step 6b).
  const rootPane = roomRootPaneNow(worktreeId, view)
  const parts = roomRightPanes(layout, view).filter((id) => !hidden.includes(id) && id !== rootPane)
  return { left: panes.left, parts, root: rootPane }
}

/** The parts of the room in the workspace's left room pane. Null when it shows no room. */
export function roomPartsNow(
  state: PartsState,
  worktreeId: string
): { left: string; parts: string[]; root: string | null } | null {
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  return view?.room ? roomPartsFor(state, worktreeId, view.chat) : null
}

/** Why a room cannot take one more part, keep a tab on its right side or split its parent. */
export type RoomPartBlock = ShowTooBlock | 'chatSide' | 'rootSide'

/** The reason, in plain words. */
export function roomPartBlockText(block: RoomPartBlock): string {
  switch (block) {
    case 'full':
      return translate('fleet.chatRooms.showToo.full', 'A room shows up to three parts')
    case 'alone':
      return translate('fleet.chatRooms.showToo.alone', 'It has a part of its own already')
    case 'chatSide':
      return translate('fleet.chatRooms.showToo.chatSide', 'A room’s tabs stay on its right side')
    case 'rootSide':
      return translate(
        'fleet.chatRooms.showToo.rootSide',
        'The room’s parent stays alone on the left'
      )
  }
}

/** Says why a part action is blocked. One toast at a time, so a drag hovering does not pile up. */
export function sayRoomPartBlocked(block: RoomPartBlock): void {
  toast(roomPartBlockText(block), { id: 'room-part-blocked' })
}

/** Why "Show too" cannot give this room tab its own part now, or null when it can. */
export function showTooBlockFor(
  state: PartsState,
  worktreeId: string,
  chat: ChatKey,
  tabId: string
): ShowTooBlock | null {
  const room = roomPartsFor(state, worktreeId, chat)
  const from = state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId
  if (!room || !from) {
    return null
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const order = state.groupsByWorktree[worktreeId]?.find((group) => group.id === from)?.tabOrder
  const tabsInFrom = chatSideTabIds({
    order: order ?? [],
    links: owners.links,
    shared: owners.shared,
    chat
  }).length
  return showTooBlock({ parts: room.parts, from, tabsInFrom })
}

/**
 * The tab-drag seam: whether dragging this tab onto a side of `groupId` may make a new pane there.
 * Inside a room, at most three parts; a room tab never splits the chat side, and nothing splits a
 * page room's parent. When not, a toast says why while the drag is there.
 */
export function roomTabSplitAllowed(worktreeId: string, tabId: string, groupId: string): boolean {
  const state = useAppStore.getState()
  const room = roomPartsNow(state, worktreeId)
  const from = state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId
  if (!room || !from || roomSplitAllowed({ from, to: groupId, ...room })) {
    return true
  }
  sayRoomPartBlocked(
    groupId === room.left ? 'chatSide' : groupId === room.root ? 'rootSide' : 'full'
  )
  return false
}
