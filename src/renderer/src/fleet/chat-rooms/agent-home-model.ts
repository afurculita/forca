import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { PaneTabKind } from '../pane-tab-kinds/pane-tab-kinds'
import { isChatRoomOn, type ChatRoomData } from './chat-room-model'
import { hiddenRightPanes, livingChatKeys, roomRightPanes } from './room-right-panes'
import { ownerThroughTerminal, type ChatKey, type WorkspaceTabOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'

// Forca fork (FOR-448, fleet/plans/simple-screens.md "Rules for agents"): what an agent opens is
// made in its own chat's room, as an unselected tab at the end of the room's first right-side
// pane. Never where focus is, never in the person's panes, never in another chat's room.

/** The chat a call names, and the chat that owns what it opens (a chat's terminal hands it on). */
export type AgentOwner = { owner: ChatKey; from: string | null }

export function agentOwnerOf(
  tabs: readonly Tab[],
  owners: WorkspaceTabOwners,
  rooms: Pick<ChatRoomData, 'rooms'>,
  chat: ChatKey
): AgentOwner {
  const chatTab = tabs.find((tab) => chatKeyForTab(tab) === chat)
  const terminalIsChat = chatTab?.viewMode === 'chat' || isChatRoomOn(rooms, chat)
  const owner = ownerThroughTerminal(owners, chat, terminalIsChat)
  // The chat's own call puts the tab right under the chat; a call from a terminal the chat owns
  // (a script, a dev server) puts it under that terminal.
  return { owner, from: owner === chat ? null : chat.slice('tab:'.length) }
}

/**
 * Whether the owner keeps its views in a room: a native chat, a terminal shown as a chat, or a
 * chat the person made a room. A plain terminal is no chat to sit by: its views are placed as
 * before (upstream placement, then the owner watcher).
 */
export function ownerHasRoom(
  tabs: readonly Tab[],
  rooms: Pick<ChatRoomData, 'rooms'>,
  owner: ChatKey
): boolean {
  if (owner.startsWith('session:') || isChatRoomOn(rooms, owner)) {
    return true
  }
  return tabs.some((tab) => chatKeyForTab(tab) === owner && tab.viewMode === 'chat')
}

export type AgentHomeInput = {
  worktreeId: string
  groups: readonly TabGroup[]
  tabs: readonly Tab[]
  layout: TabGroupLayoutNode | undefined
  rooms: Pick<ChatRoomData, 'rooms' | 'panes'>
  /** Per chat key: the right-side panes only that room shows (room-own-panes-store). */
  roomOwnPanes: Readonly<Record<string, readonly string[]>>
  takesKind: (groupId: string) => boolean
}

/**
 * The pane an owner's new view goes to, or null (placed as before). The workspace's room panes,
 * when laid out: the first pane of the right side this owner's room shows (not a part another
 * room made). Every room shares that side and shows only its own tabs there, so a room that is
 * not on screen just gains a tab it shows once it comes back. With no room panes yet, the pane
 * holding the owner's chat: the view waits there, unselected, beside its chat, and laying the
 * room out moves it to the right side (arrangeChatRoom).
 */
export function agentHomeGroup(input: AgentHomeInput, owner: ChatKey): string | null {
  const { groups, tabs, layout, rooms } = input
  if (!ownerHasRoom(tabs, rooms, owner)) {
    return null
  }
  const has = (id: string): boolean => groups.some((group) => group.id === id)
  const panes = rooms.panes[input.worktreeId]
  if (panes && panes.left !== panes.right && has(panes.left) && has(panes.right)) {
    const right = roomRightPanes(layout, panes)
    const hidden = new Set(
      hiddenRightPanes({
        rightPanes: right,
        mainRight: panes.right,
        chat: owner,
        byRoom: input.roomOwnPanes,
        living: livingChatKeys(tabs)
      })
    )
    return right.find((id) => has(id) && !hidden.has(id) && input.takesKind(id)) ?? null
  }
  const chatTab = tabs.find((tab) => chatKeyForTab(tab) === owner)
  return chatTab && has(chatTab.groupId) && input.takesKind(chatTab.groupId)
    ? chatTab.groupId
    : null
}

/** Per chat key (chats and the terminals they own): where their agent's new terminals go. */
export function agentTerminalHomes(
  input: Omit<AgentHomeInput, 'takesKind'> & {
    owners: WorkspaceTabOwners
    takes: (groupId: string, kind: PaneTabKind) => boolean
  }
): Record<string, string> {
  const homes: Record<string, string> = {}
  const withKind = { ...input, takesKind: (id: string) => input.takes(id, 'terminal') }
  for (const tab of input.tabs) {
    const key = chatKeyForTab(tab)
    if (!key) {
      continue
    }
    const { owner } = agentOwnerOf(input.tabs, input.owners, input.rooms, key)
    const groupId = agentHomeGroup(withKind, owner)
    if (groupId) {
      homes[key] = groupId
    }
  }
  return homes
}
