import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { PaneTabKind } from '../pane-tab-kinds/pane-tab-kinds'
import { isChatRoomOn, type ChatRoomData } from './chat-room-model'
import {
  isRoomSidePane,
  paneOutsideRoom,
  roomHiddenPaneIds,
  roomRightPanes
} from './room-right-panes'
import {
  isSharedTab,
  ownerThroughTerminal,
  type ChatKey,
  type RoomShowOwners,
  type TabOpenedBy,
  type WorkspaceTabOwners
} from './tab-owner-model'
import { canHaveChatOwner, chatKeyForTab } from './tab-owner-resolve'
import { outOfRootPane } from './room-root-panes'
import { pickRoomEmulatorPane } from './room-aim-panes'

// Forca fork (fleet/plans/rooms-simplify.md rule 3, step 5): one rule for where a new tab opens,
// pure, so every opening path is one row of a table test (room-placement-model.test.ts).

/** Who asks for a new tab, and from where. Callers declare it before the tab is made. */
export type PlaceIntent =
  /** A room's "+" (header, tab row, a row's "+"), aimed at one of its parts. */
  | { from: 'room-plus'; chat: ChatKey; pane: string; kind: 'browser' | 'terminal' | 'simulator' }
  /** A link or button clicked in a chat. */
  | { from: 'chat-link'; chat: ChatKey }
  /** A link or popup from a page (target=_blank, window.open, Open Link in New Tab). */
  | { from: 'page-link'; openerTabId: string }
  /** A URL clicked in a terminal. */
  | { from: 'terminal-link'; terminalTabId: string }
  /** "+" on a Tabs row. */
  | { from: 'tabs-plus'; parentTabId: string }
  /** A pick in the sidebar Start box: a new room, or under the view it was aimed at. */
  | ({ from: 'start-box'; background?: { groupId: string; tabId: string } } & (
      | { aim: 'new-room' }
      | { aim: 'under'; parentTabId: string }
    ))
  /** An agent's `orca tab create`, `terminal create` or `file open`, its chat named by the CLI. */
  | { from: 'agent'; chat: ChatKey; kind: PaneTabKind }
  /** A review comment or failed run link, routed to the chat that made the pull request. */
  | { from: 'pr-link'; chat: ChatKey }
  /** Upstream's emulator buttons (a pane's "+" menu, an empty pane), asked from `pane`. */
  | { from: 'app-button'; pane: string; kind: 'simulator' }
  /** Nobody declared anything. */
  | { from: 'none' }

/** Every tab has one home: a chat's room, Shared (every room), or Tabs. */
export type PlaceHome = ChatKey | 'shared' | 'tabs'

export type Placement = {
  home: PlaceHome
  /** Tabs: the view it was opened from, listed above it. */
  under?: string
  /** Create: the pane to make it in (null: where upstream puts it). Reveal: the part that asked. */
  pane: string | null
  /** Shown once made. An agent's tab waits with a blue dot. */
  select: boolean
  action: 'create' | 'reveal'
  /** Reveal: the tab that is already open. */
  tabId?: string
  /** Reveal, asked from a room it does not live in: offer "Move it here". */
  offerMove?: boolean
  /** It landed somewhere it does not belong: move it to this pane. */
  move?: string
  by: TabOpenedBy
  blocked?: 'room-gone'
}

/** What the room rules read to place an agent's view in its room. */
export type RoomPaneInput = {
  worktreeId: string
  groups: readonly TabGroup[]
  tabs: readonly Tab[]
  layout: TabGroupLayoutNode | undefined
  rooms: Pick<ChatRoomData, 'rooms' | 'panes'>
  /** Who owns which tab: a room draws only the parts that hold a tab it shows. */
  owners: RoomShowOwners
  takesKind: (groupId: string) => boolean
}

export type PlaceState = Omit<RoomPaneInput, 'owners' | 'takesKind'> & {
  owners: WorkspaceTabOwners
  /** The chat in the room panes' left pane (a room or a plain chat), or null. */
  side: { chat: ChatKey; left: string; right: string; room: boolean } | null
  /** The focused pane. */
  focused: string | null
  takes: (groupId: string, kind: PaneTabKind) => boolean
  /** The workspace's open emulator (one per workspace), if any. */
  emulator: string | null
  /** Placing a tab that already landed: where, and what it is. */
  landed?: { pane: string; tab: Pick<Tab, 'id' | 'entityId' | 'contentType'> }
}

/** The chat that owns what `chat`'s agent opens: a chat's own terminal hands it on. */
export function agentOwnerOf(
  tabs: readonly Tab[],
  owners: WorkspaceTabOwners,
  rooms: Pick<ChatRoomData, 'rooms'>,
  chat: ChatKey
): ChatKey {
  const chatTab = tabs.find((tab) => chatKeyForTab(tab) === chat)
  const terminalIsChat = chatTab?.viewMode === 'chat' || isChatRoomOn(rooms, chat)
  return ownerThroughTerminal(owners, chat, terminalIsChat)
}

/** Whether the owner keeps its views in a room: a native chat, a chat view or room, not a plain terminal. */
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

/**
 * The pane a room's new view goes to when nobody named a part, or null. The first part of the
 * right side this room draws (not a part that holds only other rooms' tabs); every room shares that
 * side and shows only its own tabs there. With no room panes yet, the pane holding the chat: the
 * view waits there, unselected, and laying the room out moves it to the right side.
 */
export function roomHomePane(input: RoomPaneInput, owner: ChatKey): string | null {
  const { groups, tabs, layout, rooms } = input
  if (!ownerHasRoom(tabs, rooms, owner)) {
    return null
  }
  const has = (id: string): boolean => groups.some((group) => group.id === id)
  const panes = rooms.panes[input.worktreeId]
  if (panes && panes.left !== panes.right && has(panes.left) && has(panes.right)) {
    const right = roomRightPanes(layout, panes)
    const hidden = new Set(
      roomHiddenPaneIds({ layout, view: { ...panes, chat: owner }, tabs, owners: input.owners })
    )
    return right.find((id) => has(id) && !hidden.has(id) && input.takesKind(id)) ?? null
  }
  const chatTab = tabs.find((tab) => chatKeyForTab(tab) === owner)
  return chatTab && has(chatTab.groupId) && input.takesKind(chatTab.groupId)
    ? chatTab.groupId
    : null
}

/** An open tab asked for again: shown where it lives; from another room, "Move it here". */
function reveal(
  state: PlaceState,
  tabId: string,
  asked: ChatKey | null,
  pane: string | null
): Placement {
  const { owners } = state
  const linked = Object.hasOwn(owners.links, tabId) ? owners.links[tabId].chat : null
  const home: PlaceHome = linked ?? (isSharedTab(owners, tabId) ? 'shared' : 'tabs')
  return {
    home,
    pane,
    select: true,
    action: 'reveal',
    tabId,
    offerMove: asked !== null && home !== 'shared' && home !== asked,
    by: 'user'
  }
}

const shown = (home: PlaceHome, pane: string | null, under?: string): Placement => ({
  home,
  pane,
  select: true,
  action: 'create',
  by: 'user',
  ...(under ? { under } : {})
})

/** No intent: a tab that lands in a part of the room on screen is that room's, else Tabs'. */
function placeLanded(state: PlaceState): Placement {
  const { side, landed } = state
  if (!landed || !side) {
    return shown('tabs', landed?.pane ?? null)
  }
  const parts = roomRightPanes(state.layout, side)
  return shown(parts.includes(landed.pane) ? side.chat : 'tabs', landed.pane)
}

/**
 * Opened from a view (a page's link, a terminal's URL, a Tabs row's "+", the Start box aimed at
 * it): the view's home. A Shared view's new tab is the room's on screen. A chat that is a room
 * keeps it. A view no chat owns has it listed under it in Tabs.
 */
function placeFromView(state: PlaceState, openerTabId: string): Placement {
  const opener = state.tabs.find((tab) => tab.id === openerTabId)
  if (!opener) {
    return placeLanded(state)
  }
  const { owners } = state
  const link = owners.links[opener.id]
  if (link) {
    return shown(link.chat, opener.groupId)
  }
  if (isSharedTab(owners, opener.id)) {
    return state.landed ? placeLanded(state) : shown(state.side?.chat ?? 'tabs', opener.groupId)
  }
  const openerChat = chatKeyForTab(opener)
  // A chat is a room's root; a terminal counts as one only once it owns views or is a room.
  const isRoomChat =
    openerChat !== null &&
    (opener.contentType === 'agent-session' ||
      ownerHasRoom(state.tabs, state.rooms, openerChat) ||
      Object.values(owners.links).some((entry) => entry.chat === openerChat))
  if (openerChat && isRoomChat) {
    return shown(openerChat, opener.groupId)
  }
  return shown('tabs', opener.groupId, opener.id)
}

function placeAgent(state: PlaceState, chat: ChatKey, kind: PaneTabKind): Placement {
  const owner = agentOwnerOf(state.tabs, state.owners, state.rooms, chat)
  const hasRoom = ownerHasRoom(state.tabs, state.rooms, owner)
  const pane = hasRoom
    ? roomHomePane({ ...state, takesKind: (id) => state.takes(id, kind) }, owner)
    : null
  const placement: Placement = { home: owner, pane, select: false, action: 'create', by: 'agent' }
  // An owner with no room had it placed by focus, maybe in another chat's room: it moves out.
  const { side, landed } = state
  if (
    !hasRoom &&
    landed &&
    side &&
    side.chat !== owner &&
    isRoomSidePane(state.layout, side, landed.pane)
  ) {
    const out = paneOutsideRoom(state.layout, side)
    return out ? { ...placement, move: out } : placement
  }
  return placement
}

/**
 * A pull request's link: that chat's room, in its first part, shown. A page that landed elsewhere
 * moves there. A plain chat (no room) just owns it. A chat that is gone: as if nobody asked.
 */
function placePullRequestLink(state: PlaceState, chat: ChatKey): Placement {
  if (!state.tabs.some((tab) => chatKeyForTab(tab) === chat)) {
    return placeLanded(state)
  }
  const pane = roomHomePane({ ...state, takesKind: (id) => state.takes(id, 'browser') }, chat)
  const from = state.landed?.pane
  return { ...shown(chat, pane), ...(pane && from && from !== pane ? { move: pane } : {}) }
}

function placeAppButton(state: PlaceState, from: string): Placement {
  const { side } = state
  const pane =
    side?.room === true
      ? pickRoomEmulatorPane({
          rightPanes: roomRightPanes(state.layout, side),
          left: side.left,
          right: side.right,
          from,
          focused: state.focused
        })
      : null
  const asked = side && pane ? side.chat : null
  if (state.emulator) {
    return reveal(state, state.emulator, asked, pane)
  }
  return shown(asked ?? 'tabs', pane)
}

function placeRoomPlus(
  state: PlaceState,
  intent: Extract<PlaceIntent, { from: 'room-plus' }>
): Placement {
  const { chat, kind } = intent
  if (!state.tabs.some((tab) => chatKeyForTab(tab) === chat)) {
    return { ...shown('tabs', null), select: false, blocked: 'room-gone' }
  }
  const onScreen = state.side?.chat === chat ? state.side : null
  const parts = onScreen ? roomRightPanes(state.layout, onScreen) : []
  const pane = parts.includes(intent.pane) ? intent.pane : (onScreen?.right ?? intent.pane)
  if (kind === 'simulator' && state.emulator) {
    return reveal(state, state.emulator, chat, pane)
  }
  return shown(chat, pane)
}

/** Where a new tab goes, for every way of opening one (rooms-simplify.md rule 3). */
export function placeNewTab(intent: PlaceIntent, state: PlaceState): Placement {
  // Never into a page room's root pane (step 6b).
  return outOfRootPane(placeByIntent(intent, state), state)
}

function placeByIntent(intent: PlaceIntent, state: PlaceState): Placement {
  const { landed, side } = state
  // A chat is a room of its own, never another's tab. One that lands on a room's right side goes
  // to the chat pane, where a chat shows.
  if (landed && !canHaveChatOwner(landed.tab)) {
    const move =
      landed.tab.contentType === 'agent-session' && isRoomSidePane(state.layout, side, landed.pane)
        ? side?.left
        : undefined
    return { ...shown('tabs', landed.pane), ...(move ? { move } : {}) }
  }
  switch (intent.from) {
    case 'room-plus':
      return placeRoomPlus(state, intent)
    case 'chat-link':
      return shown(intent.chat, null)
    case 'page-link': {
      // A popup of an agent's page is the agent's too.
      const by = state.owners.links[intent.openerTabId]?.by ?? 'user'
      return { ...placeFromView(state, intent.openerTabId), by }
    }
    case 'terminal-link':
      return placeFromView(state, intent.terminalTabId)
    case 'tabs-plus':
      return placeFromView(state, intent.parentTabId)
    case 'start-box': {
      const placement =
        intent.aim === 'new-room' ? shown('tabs', null) : placeFromView(state, intent.parentTabId)
      return intent.background ? { ...placement, select: false } : placement
    }
    case 'agent':
      return placeAgent(state, intent.chat, intent.kind)
    case 'pr-link':
      return placePullRequestLink(state, intent.chat)
    case 'app-button':
      return placeAppButton(state, intent.pane)
    case 'none':
      return placeLanded(state)
  }
}

/**
 * Routing before a tab is made: the left room pane holds only chats, so any other tab bound there
 * goes to the room's right side. Undefined keeps the pane it was bound for.
 */
export function roomLandingPane(
  side: PlaceState['side'],
  landing: string,
  isChat: boolean
): string | undefined {
  return side && !isChat && landing === side.left ? side.right : undefined
}

/** Per chat key (chats and the terminals they own): where their agent's new terminals go. */
export function agentTerminalHomes(state: PlaceState): Record<string, string> {
  const homes: Record<string, string> = {}
  for (const tab of state.tabs) {
    const key = chatKeyForTab(tab)
    const pane = key
      ? placeNewTab({ from: 'agent', chat: key, kind: 'terminal' }, state).pane
      : null
    if (key && pane) {
      homes[key] = pane
    }
  }
  return homes
}
