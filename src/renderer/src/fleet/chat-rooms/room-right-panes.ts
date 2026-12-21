import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  findRoomSplit,
  isChatRoomOn,
  layoutLeaves,
  leftPaneChat,
  type ChatRoomData,
  type ChatRoomPanes
} from './chat-room-model'
import { roomShowsTab, type RoomShowOwners } from './tab-owner-model'

// Forca fork: a room's right side can be split into parts. Every room shares the workspace's one
// frame; a room draws only the parts that hold a tab it shows (fleet/plans/rooms-simplify.md,
// step 7). Part sizes live in the frame, so they are the same for every room.

/**
 * The panes on a room's right side, first to last: the right pane, and any pane it was split into.
 * Just the right pane when the layout has no room split (yet).
 */
export function roomRightPanes(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): string[] {
  const found = findRoomSplit(layout, panes)
  return found && found.node.type === 'split' ? layoutLeaves(found.node.second) : [panes.right]
}

/** The right-side pane next to one that closes: the one after it, else the one before. */
export function neighbourRightPane(rightPanes: readonly string[], groupId: string): string | null {
  const index = rightPanes.indexOf(groupId)
  if (index === -1) {
    return null
  }
  return rightPanes[index + 1] ?? rightPanes[index - 1] ?? null
}

/**
 * The right-side parts that sit below another one (in the lower half of a top/bottom split), such
 * as the part "Add bottom pane" makes. ⌘J hides these for one room. Never the main right pane.
 */
export function lowerRightPanes(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): string[] {
  const found = findRoomSplit(layout, panes)
  if (!found || found.node.type !== 'split') {
    return []
  }
  const lower = (node: TabGroupLayoutNode, below: boolean): string[] =>
    node.type === 'leaf'
      ? below && node.groupId !== panes.right
        ? [node.groupId]
        : []
      : [...lower(node.first, below), ...lower(node.second, below || node.direction === 'vertical')]
  return lower(found.node.second, false)
}

export type RoomPartsInput = {
  layout: TabGroupLayoutNode | undefined
  view: ChatRoomPanes & { chat: string }
  tabs: readonly { id: string; groupId: string }[]
  owners: RoomShowOwners
}

/**
 * The right-side parts a room leaves out: every part whose tabs are all other rooms' (none it
 * shows, its own or shared). An empty part, just made, shows in every room until something lands
 * in it. The main right pane always stays here, since new tabs land there; a room with no tabs at
 * all folds its whole side instead (useFoldedChatSide).
 * `lowerHidden` (⌘J) leaves out its lower parts too.
 */
export function roomHiddenPaneIds(input: RoomPartsInput & { lowerHidden?: boolean }): string[] {
  const { layout, view, tabs, owners } = input
  const used = new Set(tabs.map((tab) => tab.groupId))
  const holding = new Set(
    tabs.filter((tab) => roomShowsTab(owners, view.chat, tab.id)).map((tab) => tab.groupId)
  )
  const lower = new Set(input.lowerHidden ? lowerRightPanes(layout, view) : [])
  return roomRightPanes(layout, view).filter(
    (id) => id !== view.right && ((used.has(id) && !holding.has(id)) || lower.has(id))
  )
}

export type RoomBottomPaneState = 'none' | 'shown' | 'folded'

/** Whether the room draws a lower part, and whether ⌘J hid it. */
export function roomBottomPaneState(
  input: RoomPartsInput & { lowerHidden?: boolean }
): RoomBottomPaneState {
  const empty = roomHiddenPaneIds({ ...input, lowerHidden: false })
  const lower = lowerRightPanes(input.layout, input.view).filter((id) => !empty.includes(id))
  if (lower.length === 0) {
    return 'none'
  }
  return input.lowerHidden ? 'folded' : 'shown'
}

/**
 * Whether a tab bound for `landing` is opened on a chat's right side: its right pane, or a part
 * that holds a tab the chat's room shows. Such a tab stays in the room, so no "Browsers" pane pulls
 * it away.
 */
export function isChatRoomSidePane(
  input: { groups: readonly TabGroup[]; tabs: readonly Tab[]; landing: string },
  data: ChatRoomData,
  owners: RoomShowOwners
): boolean {
  const worktreeId = input.groups[0]?.worktreeId
  const panes = worktreeId ? data.panes[worktreeId] : undefined
  const left = leftPaneChat(input.groups, input.tabs, panes)
  // A chat on the left, room or plain chat (a plain terminal counts only as a room).
  if (!panes || !left || (!left.shownAsChat && !isChatRoomOn(data, left.chat))) {
    return false
  }
  return (
    panes.right === input.landing ||
    input.tabs.some(
      (tab) => tab.groupId === input.landing && roomShowsTab(owners, left.chat, tab.id)
    )
  )
}

/** Whether a pane is on a room's right side: its right pane, or another part there. */
export function isRoomSidePane(
  layout: TabGroupLayoutNode | undefined,
  panes: { left: string; right: string } | null | undefined,
  groupId: string
): boolean {
  return !!panes && groupId !== panes.left && roomRightPanes(layout, panes).includes(groupId)
}

/** The first pane outside the room (not its chat pane, not its right side), or null. */
export function paneOutsideRoom(
  layout: TabGroupLayoutNode | undefined,
  panes: { left: string; right: string }
): string | null {
  if (!layout) {
    return null
  }
  const room = new Set([panes.left, ...roomRightPanes(layout, panes)])
  return layoutLeaves(layout).find((id) => !room.has(id)) ?? null
}
