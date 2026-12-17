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
import type { RoomBottomPane } from './room-bottom-pane-store'
import { chatKeyForTab } from './tab-owner-resolve'

// Forca fork: a room's right side can be split (fleet/plans/shared-tabs.md, step 5). Every pane
// there belongs to the room: its strip filters to the room's tabs and has a shared section.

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

/** The bottom pane's id while it is still one of the room's right-side panes; null once it is gone. */
export function liveBottomPane(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  groupId: string | undefined
): string | null {
  return groupId && groupId !== panes.right && roomRightPanes(layout, panes).includes(groupId)
    ? groupId
    : null
}

export type RoomBottomPaneState = 'none' | 'shown' | 'folded'

/** Whether the room has a bottom pane, and whether it is folded. */
export function roomBottomPaneState(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  entry: RoomBottomPane | undefined
): RoomBottomPaneState {
  if (!liveBottomPane(layout, panes, entry?.groupId)) {
    return 'none'
  }
  return entry?.folded ? 'folded' : 'shown'
}

/**
 * The right-side panes the chat on screen leaves out: panes another living chat made while it was on
 * screen. The main right pane, and panes no chat claims, show in every room.
 */
export function hiddenRightPanes(input: {
  rightPanes: readonly string[]
  mainRight: string
  chat: string
  byRoom: Readonly<Record<string, readonly string[]>>
  living: ReadonlySet<string>
}): string[] {
  const { rightPanes, mainRight, chat, byRoom, living } = input
  const mine = new Set(byRoom[chat] ?? [])
  const others = new Set(
    Object.entries(byRoom)
      .filter(([key]) => key !== chat && living.has(key))
      .flatMap(([, ids]) => ids)
  )
  return rightPanes.filter((id) => id !== mainRight && !mine.has(id) && others.has(id))
}

/** The chats with a tab open in a workspace: a pane claimed by a chat that is gone shows everywhere. */
export function livingChatKeys(tabs: readonly Parameters<typeof chatKeyForTab>[0][]): Set<string> {
  const keys = new Set<string>()
  for (const tab of tabs) {
    const key = chatKeyForTab(tab)
    if (key) {
      keys.add(key)
    }
  }
  return keys
}

/** What the chat on screen leaves out: other rooms' own splits, and its own bottom pane if folded. */
export function roomHiddenPaneIds(input: {
  layout: TabGroupLayoutNode | undefined
  view: ChatRoomPanes & { chat: string }
  byRoom: Readonly<Record<string, readonly string[]>>
  living: ReadonlySet<string>
  bottom: RoomBottomPane | undefined
}): string[] {
  const { layout, view, byRoom, living, bottom } = input
  const hidden = hiddenRightPanes({
    rightPanes: roomRightPanes(layout, view),
    mainRight: view.right,
    chat: view.chat,
    byRoom,
    living
  })
  const folded = bottom?.folded ? liveBottomPane(layout, view, bottom.groupId) : null
  return folded ? [...hidden, folded] : hidden
}

/**
 * Whether a tab bound for `landing` is opened on a chat's right side: its right pane, or a pane the
 * room made there (`ownPanes`). Such a tab stays in the room, so no "Browsers" pane pulls it away.
 */
export function isChatRoomSidePane(
  input: { groups: readonly TabGroup[]; tabs: readonly Tab[]; landing: string },
  data: ChatRoomData,
  ownPanes: Readonly<Record<string, readonly string[]>>
): boolean {
  const worktreeId = input.groups[0]?.worktreeId
  const panes = worktreeId ? data.panes[worktreeId] : undefined
  const left = leftPaneChat(input.groups, input.tabs, panes)
  // A chat on the left, room or plain chat (a plain terminal counts only as a room).
  if (!panes || !left || (!left.shownAsChat && !isChatRoomOn(data, left.chat))) {
    return false
  }
  return panes.right === input.landing || !!ownPanes[left.chat]?.includes(input.landing)
}
