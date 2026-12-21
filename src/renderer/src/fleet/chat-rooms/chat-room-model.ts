import type {
  Tab,
  TabContentType,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { roomShowsTab, type ChatKey, type TabOwnerLink } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'

/** How much of the width the chat takes in a room, as a share of the split. */
export const DEFAULT_ROOM_RATIO = 0.38
export const MIN_ROOM_RATIO = 0.25
export const MAX_ROOM_RATIO = 0.7

/** What a chat keeps about its room. Kept after "Make it a chat", so its width comes back. */
export type ChatRoomEntry = {
  on: boolean
  ratio: number
  /**
   * The tab the room showed last in each part, its own or a shared one, newest first: at most one
   * per part (rooms-simplify.md rule 6).
   */
  lastTabs: readonly string[]
  /** The room's tabs are hidden: only its chat shows (⌘\, the button in its header). */
  tabsHidden?: true
  /** The room's chat floats over its tabs instead of sitting in its pane. */
  floating?: true
  /** ⌘J hid the room's lower parts (the bottom pane); other rooms still draw them. */
  lowerHidden?: true
  /** Whether the room's tabs unfold under its row in the sidebar. */
  treeOpen: boolean
  /** A terminal chat's workspace, so its entry goes once its tab is gone from there. */
  worktreeId?: string
  /**
   * The page, file or terminal the room started from ("Let it act" on it). It is the room's top
   * row in the sidebar, with the chat under it (fleet/plans/room-tree.md, step 6).
   */
  rootTabId?: string
}

/** The two panes rooms use in a workspace: the chat on the left, its tabs on the right. */
export type ChatRoomPanes = { left: string; right: string }

export type ChatRoomData = {
  rooms: Partial<Record<ChatKey, ChatRoomEntry>>
  panes: Record<string, ChatRoomPanes>
}

/** A room on screen in a workspace: the chat shown in the left pane, in room mode. */
export type ChatRoomView = {
  worktreeId: string
  chat: ChatKey
  chatTabId: string
  left: string
  right: string
}

/** How the tree and the all-tabs view group a room's tabs. */
export type RoomTabSection = 'pages' | 'terminals' | 'changes' | 'files'

export const ROOM_TAB_SECTIONS: readonly RoomTabSection[] = [
  'pages',
  'terminals',
  'changes',
  'files'
]

export function newChatRoomEntry(): ChatRoomEntry {
  return { on: true, ratio: DEFAULT_ROOM_RATIO, lastTabs: [], treeOpen: true }
}

export function clampRoomRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) {
    return DEFAULT_ROOM_RATIO
  }
  return Math.min(MAX_ROOM_RATIO, Math.max(MIN_ROOM_RATIO, ratio))
}

export function isChatRoomOn(data: Pick<ChatRoomData, 'rooms'>, chat: ChatKey | null): boolean {
  return chat !== null && data.rooms[chat]?.on === true
}

export function roomTabSection(kind: TabContentType): RoomTabSection | null {
  switch (kind) {
    case 'browser':
    case 'simulator':
      return 'pages'
    case 'terminal':
      return 'terminals'
    case 'editor':
      return 'files'
    case 'diff':
    case 'conflict-review':
    case 'check-details':
    case 'git-graph':
    case 'pull-request':
      return 'changes'
    case 'agent-session':
    case 'room':
      return null
  }
}

type GroupsAndTabs = {
  groupsByWorktree: Readonly<Record<string, readonly TabGroup[]>>
  unifiedTabsByWorktree: Readonly<Record<string, readonly Tab[]>>
}

/**
 * The chat in the left pane of a workspace's room panes, room or not. The shared right pane shows
 * only this chat's own tabs, so other rooms' tabs never mix in after a plain chat comes on screen.
 */
export type ChatSideView = ChatRoomView & { room: boolean }

/** The room on screen in a workspace, or null when its left pane shows no room chat. */
export function chatRoomView(
  state: GroupsAndTabs,
  data: ChatRoomData,
  worktreeId: string
): ChatRoomView | null {
  const side = chatSideView(state, data, worktreeId)
  if (!side?.room) {
    return null
  }
  const { chat, chatTabId, left, right } = side
  return { worktreeId, chat, chatTabId, left, right }
}

/** The chat in the room panes' left pane, or null when that pane shows no chat. */
export function chatSideView(
  state: GroupsAndTabs,
  data: ChatRoomData,
  worktreeId: string
): ChatSideView | null {
  return workspaceSideView(
    state.groupsByWorktree[worktreeId] ?? [],
    state.unifiedTabsByWorktree[worktreeId] ?? [],
    data,
    worktreeId
  )
}

/**
 * The chat tab shown in a workspace's left room pane, before asking whether it is a room.
 * `shownAsChat`: a native chat, or a terminal shown as one. A plain terminal counts only as a room.
 */
export type LeftPaneChat = { chat: ChatKey; chatTabId: string; shownAsChat: boolean }

export function leftPaneChat(
  groups: readonly TabGroup[],
  tabs: readonly Tab[],
  panes: ChatRoomPanes | undefined
): LeftPaneChat | null {
  if (!panes || panes.left === panes.right) {
    return null
  }
  const left = groups.find((group) => group.id === panes.left)
  if (!left?.activeTabId || !groups.some((group) => group.id === panes.right)) {
    return null
  }
  const chatTab = tabs.find((tab) => tab.id === left.activeTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (!chatTab || !chat) {
    return null
  }
  const shownAsChat = chatTab.contentType === 'agent-session' || chatTab.viewMode === 'chat'
  return { chat, chatTabId: chatTab.id, shownAsChat }
}

function workspaceSideView(
  groups: readonly TabGroup[],
  tabs: readonly Tab[],
  data: ChatRoomData,
  worktreeId: string
): ChatSideView | null {
  const panes = data.panes[worktreeId]
  const left = leftPaneChat(groups, tabs, panes)
  const room = left !== null && isChatRoomOn(data, left.chat)
  if (!panes || !left || (!left.shownAsChat && !room)) {
    return null
  }
  return {
    worktreeId,
    chat: left.chat,
    chatTabId: left.chatTabId,
    left: panes.left,
    right: panes.right,
    room
  }
}

/**
 * The chat's own tab to show on the right when the one shown is not its own: after its tab
 * closed, the neighbour of that tab in the strip (the next one, else the one before); else its
 * last-used tab, else its last one. Null when it has none there.
 */
export function pickOwnSideTab(input: {
  /** The right strip before the change, and the tab it showed. */
  previousOrder: readonly string[]
  previousActive: string | null
  /** The chat's own tabs in the right strip now, in strip order. */
  own: readonly string[]
  lastTabId: string | null
}): string | null {
  const { previousOrder, previousActive, own, lastTabId } = input
  if (previousActive && own.includes(previousActive)) {
    return previousActive
  }
  const index = previousActive ? previousOrder.indexOf(previousActive) : -1
  if (index >= 0) {
    const after = previousOrder.slice(index + 1).find((id) => own.includes(id))
    const before = previousOrder.slice(0, index).findLast((id) => own.includes(id))
    const near = after ?? before
    if (near) {
      return near
    }
  }
  return lastTabId && own.includes(lastTabId) ? lastTabId : (own.at(-1) ?? null)
}

/**
 * Routing: a non-chat tab bound for the left room pane goes to the right pane instead, while a
 * chat shows there, room or plain chat. It becomes that chat's tab there (the owner watcher links
 * it). Workspaces without room panes keep upstream's placement.
 */
export function chatRoomRightPane(
  input: { groups: readonly TabGroup[]; tabs: readonly Tab[]; landing: string; isChat: boolean },
  data: ChatRoomData
): string | undefined {
  const worktreeId = input.groups[0]?.worktreeId
  if (input.isChat || !worktreeId || data.panes[worktreeId]?.left !== input.landing) {
    return undefined
  }
  return workspaceSideView(input.groups, input.tabs, data, worktreeId)?.right
}

/** The room's open tabs in the order the right strip shows them. */
export function roomTabsInStripOrder(
  rightGroup: Pick<TabGroup, 'tabOrder'> | undefined,
  ownedIds: readonly string[]
): string[] {
  const owned = new Set(ownedIds)
  const inStrip = (rightGroup?.tabOrder ?? []).filter((id) => owned.has(id))
  const elsewhere = ownedIds.filter((id) => !inStrip.includes(id))
  return [...inStrip, ...elsewhere]
}

/** The next tab for ⌃Tab (1) or ⌃⇧Tab (-1), wrapping round. */
export function stepTabId(
  ids: readonly string[],
  current: string | null,
  direction: 1 | -1
): string | null {
  if (ids.length === 0) {
    return null
  }
  const index = current ? ids.indexOf(current) : -1
  if (index < 0) {
    return direction === 1 ? (ids[0] ?? null) : (ids.at(-1) ?? null)
  }
  return ids[(index + direction + ids.length) % ids.length] ?? null
}

/** The path (as TabGroupSplitNodeTree names it) of the split with `left` beside `right`. */
export function roomSplitPath(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): { path: string; ratio: number } | null {
  const found = findRoomSplit(layout, panes)
  return found && found.node.type === 'split'
    ? { path: found.path, ratio: found.node.ratio ?? 0.5 }
    : null
}

/**
 * The room's split: the chat pane on the left beside its right side, which is the right pane alone
 * or a tree of panes that holds it (the right side split down or right).
 */
export function isRoomSplit(node: TabGroupLayoutNode, panes: ChatRoomPanes): boolean {
  return (
    node.type === 'split' &&
    node.direction === 'horizontal' &&
    node.first.type === 'leaf' &&
    node.first.groupId === panes.left &&
    layoutLeaves(node.second).includes(panes.right)
  )
}

/** Every pane (tab group) in a layout tree, first to last. */
export function layoutLeaves(node: TabGroupLayoutNode): string[] {
  return node.type === 'leaf'
    ? [node.groupId]
    : [...layoutLeaves(node.first), ...layoutLeaves(node.second)]
}

/** The leaf to the right of a group, when the group is the first half of a side-by-side split. */
export function rightNeighbourLeaf(
  layout: TabGroupLayoutNode | undefined,
  groupId: string
): string | null {
  if (!layout || layout.type === 'leaf') {
    return null
  }
  if (
    layout.direction === 'horizontal' &&
    layout.first.type === 'leaf' &&
    layout.first.groupId === groupId &&
    layout.second.type === 'leaf'
  ) {
    return layout.second.groupId
  }
  return rightNeighbourLeaf(layout.first, groupId) ?? rightNeighbourLeaf(layout.second, groupId)
}

/**
 * Whether a room may use the pane to its right as its side: only a pane that takes every tab kind
 * and holds nothing but the room's own tabs. Anything else is the person's, and the room splits.
 */
export function canAdoptRoomPane(
  paneTabIds: readonly string[],
  limitedKinds: boolean,
  roomTabIds: readonly string[]
): boolean {
  const own = new Set(roomTabIds)
  return !limitedKinds && paneTabIds.every((id) => own.has(id))
}

/**
 * Whether a room may keep its chat in the pane the chat sits in: only when that pane holds nothing
 * but the room's own things (the chat, its tabs, which move right) and other chats. Anything else
 * is the person's, so the chat gets its own pane.
 */
export function canTakeChatPane(
  paneTabIds: readonly string[],
  isRoomsOwn: (tabId: string) => boolean
): boolean {
  return paneTabIds.every(isRoomsOwn)
}

/**
 * The right-pane tabs a chat's side shows: its own, and shared tabs first. A tab with no living
 * owner (no link, or a chat no longer open, such as a deleted one) is not shown: the sidebar lists
 * it under Pages, not under any chat, so a room shows only what its sidebar tree lists.
 */
export function chatSideTabIds(input: {
  order: readonly string[]
  links: Readonly<Record<string, TabOwnerLink>>
  /** Tabs shown in every room. They come first, so the strip can draw them as one section. */
  shared?: Readonly<Record<string, unknown>>
  chat: ChatKey
}): string[] {
  const { order, links, shared = {}, chat } = input
  const isShared = (id: string): boolean => Object.hasOwn(shared, id)
  const shown = order.filter((id) => roomShowsTab({ links, shared }, chat, id))
  return [...shown.filter(isShared), ...shown.filter((id) => !isShared(id))]
}

/** The layout as drawn while a room's side is folded: its split shows the chat pane alone. */
export function foldRoomSplit(
  layout: TabGroupLayoutNode,
  panes: ChatRoomPanes
): TabGroupLayoutNode {
  if (layout.type === 'leaf') {
    return layout
  }
  if (isRoomSplit(layout, panes)) {
    return layout.first
  }
  const first = foldRoomSplit(layout.first, panes)
  const second = foldRoomSplit(layout.second, panes)
  return first === layout.first && second === layout.second ? layout : { ...layout, first, second }
}

/** The split with `left` beside `right`, and its place in the layout. */
export function findRoomSplit(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  path = ''
): { node: TabGroupLayoutNode; path: string } | null {
  if (!layout || layout.type === 'leaf') {
    return null
  }
  if (isRoomSplit(layout, panes)) {
    return { node: layout, path }
  }
  const join = (side: string): string => (path.length > 0 ? `${path}.${side}` : side)
  return (
    findRoomSplit(layout.first, panes, join('first')) ??
    findRoomSplit(layout.second, panes, join('second'))
  )
}

/** Whether a tab title matches the all-tabs search, ignoring case. */
export function matchesTabSearch(title: string, query: string): boolean {
  const needle = query.trim().toLowerCase()
  return needle.length === 0 || title.toLowerCase().includes(needle)
}
