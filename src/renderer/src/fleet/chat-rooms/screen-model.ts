import { isChatKey, type ChatKey } from './tab-owner-model'

// Forca fork: what the screen shows in a workspace (fleet/plans/simple-screens.md, build step 5).
// The screen changes only when the person asks: a sidebar row, a chat row, a key, Back/Forward,
// or opening something. Focus moving between panes that are both on screen never changes it.

/** The person's own things: their panes, with the room's panes out of sight. */
export type OwnScreen = { kind: 'own' }

/** One room: its parent on the left and its right side, filling the window. */
export type RoomScreen = { kind: 'room'; chat: ChatKey }

/**
 * An outside split on screen (simple-screens.md, "Outside rooms: a split"): `id` names one of the
 * workspace's saved splits (outside-split-model.ts, split-store.ts). Each part is its own card.
 */
export type SplitScreen = { kind: 'split'; id: string }

export type Screen = OwnScreen | RoomScreen | SplitScreen

export const OWN_SCREEN: OwnScreen = { kind: 'own' }

/** Where things sit in a workspace now. */
export type ScreenPanes = {
  /** The room chat in the room's left pane, or null when that pane shows no room. */
  roomChat: ChatKey | null
  /** The room's panes: its left pane first, then every pane on its right side. */
  roomPanes: readonly string[]
  /** Every pane in the workspace's layout. */
  allPanes: readonly string[]
  /**
   * Every pane drawn while the room is on screen alone: the panes inside the room's split, or
   * every pane when the layout has no clean room split to fill (a pane split off the room's chat
   * pane). Defaults to `roomPanes`.
   */
  roomRegion?: readonly string[]
  /**
   * The split the screen shows, when it is one: the panes its room card draws (none without a
   * room part), and each own thing's tab with the pane its card draws.
   */
  split?: SplitPanes
}

export type SplitPanes = {
  roomPanes: readonly string[]
  tabs: readonly { tabId: string; groupId: string }[]
}

/**
 * How the layout is drawn: the room alone, the person's panes alone, every pane, or the split's
 * cards.
 */
export type ScreenDrawing = 'room' | 'own' | 'all' | 'split'

/** The person's panes: every pane that is not the room's. */
export function ownPanes(panes: ScreenPanes): string[] {
  return panes.allPanes.filter((id) => !panes.roomPanes.includes(id))
}

export function screenDrawing(screen: Screen, panes: ScreenPanes): ScreenDrawing {
  if (screen.kind === 'split') {
    return 'split'
  }
  if (!panes.roomChat) {
    return 'all'
  }
  if (screen.kind === 'room') {
    return 'room'
  }
  // With no panes of their own, there is nothing else to show: the room stays.
  return ownPanes(panes).length > 0 ? 'own' : 'room'
}

export function isPaneOnScreen(screen: Screen, panes: ScreenPanes, groupId: string): boolean {
  const drawing = screenDrawing(screen, panes)
  if (drawing === 'split') {
    // Unknown cards (a split still loading) count every pane, as before splits were drawn.
    return panes.split
      ? panes.split.roomPanes.includes(groupId) ||
          panes.split.tabs.some((tab) => tab.groupId === groupId)
      : true
  }
  if (drawing === 'all') {
    return true
  }
  return drawing === 'room'
    ? (panes.roomRegion ?? panes.roomPanes).includes(groupId)
    : !panes.roomPanes.includes(groupId)
}

export function sameScreen(a: Screen, b: Screen): boolean {
  if (a.kind !== b.kind) {
    return false
  }
  if (a.kind === 'room' && b.kind === 'room') {
    return a.chat === b.chat
  }
  if (a.kind === 'split' && b.kind === 'split') {
    return a.id === b.id
  }
  return true
}

/**
 * The person went to a pane on purpose (a sidebar row, a chat row, a key, Back/Forward). A pane on
 * screen keeps the screen as it is. A split stays for its room's panes and its own things' tabs
 * (`tabId`, the tab they went to): another tab in an own thing's pane is not a part, so it shows
 * the person's own panes. A pane out of sight brings its side: the room for the room's panes, the
 * person's own panes for anything else.
 */
export function screenAfterVisit(
  screen: Screen,
  panes: ScreenPanes,
  groupId: string,
  tabId?: string
): Screen {
  if (screen.kind === 'split' && panes.split && tabId) {
    const { roomPanes, tabs } = panes.split
    if (roomPanes.includes(groupId) || tabs.some((tab) => tab.tabId === tabId)) {
      return screen
    }
  } else if (isPaneOnScreen(screen, panes, groupId)) {
    return screen
  }
  if (panes.roomChat && panes.roomPanes.includes(groupId)) {
    return { kind: 'room', chat: panes.roomChat }
  }
  return OWN_SCREEN
}

/** A workspace with nothing saved yet: the side the focus is on. */
export function screenFromFocus(panes: ScreenPanes, focused: string | undefined): Screen {
  return panes.roomChat && focused && panes.roomPanes.includes(focused)
    ? { kind: 'room', chat: panes.roomChat }
    : OWN_SCREEN
}

/**
 * The room on screen names the chat in the room's left pane: when another room chat comes up there
 * (the chat before it closed), the screen follows it instead of dropping the room.
 */
export function followRoomChat(screen: Screen, panes: ScreenPanes): Screen {
  return screen.kind === 'room' && panes.roomChat && screen.chat !== panes.roomChat
    ? { kind: 'room', chat: panes.roomChat }
    : screen
}

/**
 * A room was laid out. `show`: the person asked for it (a chat row, "Make it a room", a row under
 * the chat), so it comes on screen; a split it is part of stays (`inSplit`). Else (an agent) the
 * screen stays, but a chat the person was looking at stays in sight as its room.
 */
export function screenAfterArrange(
  screen: Screen,
  chat: ChatKey,
  opts: { show: boolean; wasOnScreen: boolean; inSplit?: boolean }
): Screen {
  if (screen.kind === 'split' && (opts.inSplit || !opts.show)) {
    return screen
  }
  if (opts.show || (opts.wasOnScreen && screen.kind === 'own')) {
    return { kind: 'room', chat }
  }
  return screen
}

/**
 * Focus landed on a pane out of sight without the person asking (a closing pane, a background
 * open): the pane focus goes back to, the one before when it is on screen. Null when focus is fine.
 */
export function focusBackOnScreen(
  screen: Screen,
  panes: ScreenPanes,
  focused: string | undefined,
  before: string | undefined
): string | null {
  if (!focused || !panes.allPanes.includes(focused) || isPaneOnScreen(screen, panes, focused)) {
    return null
  }
  if (before && panes.allPanes.includes(before) && isPaneOnScreen(screen, panes, before)) {
    return before
  }
  return panes.allPanes.find((id) => isPaneOnScreen(screen, panes, id)) ?? null
}

type StampedTab = { id: string; groupId: string; lastFocusedAt?: number }

/**
 * The tab the person just went to: activating a tab on purpose stamps its focus time, while
 * focus moved by code (a close, a move) does not. Null when nothing was stamped in this change,
 * and on the first load of a workspace's tabs.
 */
export function freshlyVisitedTab(
  before: readonly StampedTab[] | undefined,
  now: readonly StampedTab[] | undefined
): StampedTab | null {
  if (!before || before.length === 0 || !now || now === before) {
    return null
  }
  const was = new Map(before.map((tab) => [tab.id, tab.lastFocusedAt]))
  const newest = Math.max(...before.map((tab) => tab.lastFocusedAt ?? 0))
  let found: StampedTab | null = null
  for (const tab of now) {
    const at = tab.lastFocusedAt
    if (at === undefined) {
      continue
    }
    const fresh = was.has(tab.id) ? was.get(tab.id) !== at : at >= newest
    if (fresh && (!found || at > (found.lastFocusedAt ?? 0))) {
      found = tab
    }
  }
  return found
}

function parseOne(raw: unknown): OwnScreen | RoomScreen | null {
  if (typeof raw !== 'object' || raw === null || !('kind' in raw)) {
    return null
  }
  if (raw.kind === 'own') {
    return OWN_SCREEN
  }
  return raw.kind === 'room' && 'chat' in raw && isChatKey(raw.chat)
    ? { kind: 'room', chat: raw.chat }
    : null
}

/**
 * A saved screen, or null when it is not one. The old "room beside your other panes" (a split
 * saved with its parts) comes back as the room.
 */
export function parseScreen(raw: unknown): Screen | null {
  if (typeof raw === 'object' && raw !== null && 'kind' in raw && raw.kind === 'split') {
    if ('id' in raw && typeof raw.id === 'string' && raw.id) {
      return { kind: 'split', id: raw.id }
    }
    const parts = 'parts' in raw && Array.isArray(raw.parts) ? raw.parts.map(parseOne) : []
    return parts.find((part) => part?.kind === 'room') ?? null
  }
  return parseOne(raw)
}
