import type {
  Tab,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { agentHomeGroup, type AgentHomeInput } from './agent-home-model'
import {
  findRoomSplit,
  isChatRoomOn,
  layoutLeaves,
  type ChatRoomData,
  type ChatRoomPanes
} from './chat-room-model'
import { hiddenRightPanes, livingChatKeys, roomRightPanes } from './room-right-panes'
import { isSharedTab, type ChatKey, type WorkspaceTabOwners } from './tab-owner-model'
import { canHaveChatOwner, chatKeyForTab } from './tab-owner-resolve'

// Forca fork (FOR-450, fleet/plans/simple-screens.md "Moving things into and out of a room"):
// the person moves a thing into a chat's room, or out of it so it is theirs. Only the person
// does this, from the sidebar; agents have no way to change who owns a tab.

/** A chat the "Move to chat…" menu offers. */
export type MoveToChatChoice = { chat: ChatKey; chatTabId: string; title: string }

/** Whether a tab is a chat itself: a native chat, or a terminal shown as a chat or a room. */
function isChatTab(tab: Tab, rooms: Pick<ChatRoomData, 'rooms'>): boolean {
  if (tab.contentType === 'agent-session') {
    return true
  }
  const key = chatKeyForTab(tab)
  return tab.contentType === 'terminal' && (tab.viewMode === 'chat' || isChatRoomOn(rooms, key))
}

/** Whether the person can move `tabId` into `chat`'s room: it is open, not a chat, not there yet. */
export function canMoveIntoChat(input: {
  tabs: readonly Tab[]
  owners: WorkspaceTabOwners
  rooms: Pick<ChatRoomData, 'rooms'>
  tabId: string
  chat: ChatKey
}): boolean {
  const { tabs, owners, rooms, tabId, chat } = input
  const tab = tabs.find((entry) => entry.id === tabId)
  if (!tab || !canHaveChatOwner(tab) || isChatTab(tab, rooms) || chatKeyForTab(tab) === chat) {
    return false
  }
  return owners.links[tabId]?.chat !== chat
}

/** Whether a tab sits in a room now: a chat owns it, or it is shared with every room. */
export function canMoveOutOfRoom(owners: WorkspaceTabOwners, tabId: string): boolean {
  return Boolean(owners.links[tabId]) || isSharedTab(owners, tabId)
}

/** The workspace's chats a tab can move to, in tab order, named by their tab's title. */
export function moveToChatChoices(input: {
  tabs: readonly Tab[]
  owners: WorkspaceTabOwners
  rooms: Pick<ChatRoomData, 'rooms'>
  tabId: string
  titleOf: (tab: Tab) => string
}): MoveToChatChoice[] {
  const choices: MoveToChatChoice[] = []
  for (const tab of input.tabs) {
    const chat = chatKeyForTab(tab)
    if (
      chat &&
      isChatTab(tab, input.rooms) &&
      !choices.some((entry) => entry.chat === chat) &&
      canMoveIntoChat({ ...input, chat })
    ) {
      choices.push({ chat, chatTabId: tab.id, title: input.titleOf(tab) })
    }
  }
  return choices
}

/** The workspace's room panes when they are laid out, or null. */
function laidOutPanes(input: AgentHomeInput): ChatRoomPanes | null {
  const panes = input.rooms.panes[input.worktreeId]
  const has = (id: string): boolean => input.groups.some((group) => group.id === id)
  return panes && panes.left !== panes.right && has(panes.left) && has(panes.right) ? panes : null
}

/**
 * Where a tab moved into `chat`'s room goes: the end of the first part of the room's right side,
 * the same place an agent's new tab goes. Null when the room is not laid out, or the tab already
 * sits on the right side that room shows.
 */
export function moveInPane(input: AgentHomeInput, chat: ChatKey, tab: Tab): string | null {
  const panes = laidOutPanes(input)
  if (!panes) {
    return null
  }
  const right = roomRightPanes(input.layout, panes)
  const hidden = hiddenRightPanes({
    rightPanes: right,
    mainRight: panes.right,
    chat,
    byRoom: input.roomOwnPanes,
    living: livingChatKeys(input.tabs)
  })
  if (right.includes(tab.groupId) && !hidden.includes(tab.groupId)) {
    return null
  }
  return agentHomeGroup(input, chat)
}

/**
 * Where tabs that leave a room's panes go: the person's first own pane (not the room's chat pane,
 * not its right side), else a new pane beside the room's split (`beside`: its first and last
 * pane). Null when the room has no clean split; then every pane is drawn and nothing hides them.
 */
export type MoveOutTarget = { pane: string } | { beside: { first: string; last: string } }

export function moveOutTarget(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes | undefined
): MoveOutTarget | null {
  if (!layout || !panes) {
    return null
  }
  const room = new Set(roomPaneIds(layout, panes))
  const own = layoutLeaves(layout).find((id) => !room.has(id))
  if (own) {
    return { pane: own }
  }
  const split = findRoomSplit(layout, panes)
  const leaves = split ? layoutLeaves(split.node) : []
  const first = leaves[0]
  const last = leaves.at(-1)
  return first && last && first !== last ? { beside: { first, last } } : null
}

/** The room's chat pane and every pane on its right side. */
export function roomPaneIds(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): string[] {
  return [panes.left, ...roomRightPanes(layout, panes)]
}
