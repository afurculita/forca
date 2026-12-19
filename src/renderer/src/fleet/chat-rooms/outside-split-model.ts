import { isChatKey, type ChatKey } from './tab-owner-model'

// Forca fork: outside splits (fleet/plans/simple-screens.md, "Outside rooms: a split", build
// step 6). A split shows independent things side by side, each in its own card: one of the
// person's own things (a tab no room owns) or a whole room. These rules are pure; outside-splits.ts
// reads the app's state for them.

/** A split shows at most this many parts. */
export const MAX_SPLIT_PARTS = 4

/** One part of a split: one of the person's own tabs, or a whole room (its chat). */
export type SplitPart = { kind: 'tab'; tabId: string } | { kind: 'room'; chat: ChatKey }

/** Side by side ('row') or one above the other ('column'). */
export type SplitDirection = 'row' | 'column'

/** A split the person made. Kept until they unsplit it. */
export type OutsideSplit = { id: string; direction: SplitDirection; parts: SplitPart[] }

/** An edge of the whole screen a sidebar row is dropped on. */
export type ScreenEdge = 'left' | 'right' | 'top' | 'bottom'

/** Why a part cannot join a split: four parts already, or a second room. */
export type SplitBlock = 'full' | 'room'

export function samePart(a: SplitPart, b: SplitPart): boolean {
  return a.kind === 'tab' && b.kind === 'tab'
    ? a.tabId === b.tabId
    : a.kind === 'room' && b.kind === 'room' && a.chat === b.chat
}

export function hasPart(split: Pick<OutsideSplit, 'parts'>, part: SplitPart): boolean {
  return split.parts.some((entry) => samePart(entry, part))
}

/** The split's room part, or null. */
export function splitRoom(split: Pick<OutsideSplit, 'parts'>): ChatKey | null {
  const room = split.parts.find((part) => part.kind === 'room')
  return room?.kind === 'room' ? room.chat : null
}

/** The split's own tabs, first to last. */
export function splitTabIds(split: Pick<OutsideSplit, 'parts'>): string[] {
  return split.parts.flatMap((part) => (part.kind === 'tab' ? [part.tabId] : []))
}

/**
 * What a dragged or clicked sidebar row adds: a chat's row, or any row of a room, adds the whole
 * room; any other row adds that one thing. `chat` is the room the row's tab belongs to (or the
 * chat the tab is), null for the person's own things.
 */
export function partForRow(tabId: string, chat: ChatKey | null): SplitPart {
  return chat ? { kind: 'room', chat } : { kind: 'tab', tabId }
}

/**
 * Why `part` cannot join `parts`, or null when it can. A part already there is no block: it just
 * stays. The workspace draws one room at a time (its room panes), so a split holds one room.
 */
export function joinBlock(parts: readonly SplitPart[], part: SplitPart): SplitBlock | null {
  if (parts.some((entry) => samePart(entry, part))) {
    return null
  }
  if (parts.length >= MAX_SPLIT_PARTS) {
    return 'full'
  }
  return part.kind === 'room' && parts.some((entry) => entry.kind === 'room') ? 'room' : null
}

/** Where a new part goes: before the others for the left and top edges, else after them. */
export function joinParts(
  parts: readonly SplitPart[],
  part: SplitPart,
  edge: ScreenEdge | null
): SplitPart[] {
  if (parts.some((entry) => samePart(entry, part))) {
    return [...parts]
  }
  return edge === 'left' || edge === 'top' ? [part, ...parts] : [...parts, part]
}

export function directionFor(edge: ScreenEdge | null): SplitDirection {
  return edge === 'top' || edge === 'bottom' ? 'column' : 'row'
}

/** What "Beside" does, given what the screen shows now. */
export type BesideResult =
  /** The split on screen takes the part. */
  | { kind: 'grow'; id: string; parts: SplitPart[] }
  /** A new split: what is on screen, and the part beside it. */
  | { kind: 'new'; direction: SplitDirection; parts: SplitPart[] }
  /** It cannot join; the screen stays. */
  | { kind: 'block'; reason: SplitBlock }
  /** Nothing to put it beside, or it is the thing on screen: it just shows. */
  | { kind: 'show' }

/**
 * "Beside", ⌥-click or a drop on an edge of the screen. `onScreen` is the split on screen, or
 * the one thing the screen shows (the room, or the person's own thing in the focused pane).
 */
export function besideResult(
  onScreen: OutsideSplit | SplitPart | null,
  part: SplitPart,
  edge: ScreenEdge | null
): BesideResult {
  if (onScreen && 'parts' in onScreen) {
    const block = joinBlock(onScreen.parts, part)
    return block
      ? { kind: 'block', reason: block }
      : { kind: 'grow', id: onScreen.id, parts: joinParts(onScreen.parts, part, edge) }
  }
  if (!onScreen || samePart(onScreen, part)) {
    return { kind: 'show' }
  }
  const block = joinBlock([onScreen], part)
  return block
    ? { kind: 'block', reason: block }
    : { kind: 'new', direction: directionFor(edge), parts: joinParts([onScreen], part, edge) }
}

/** The parts still there: a tab still open, a room whose chat is still open. */
export function liveParts(
  split: Pick<OutsideSplit, 'parts'>,
  isLive: (part: SplitPart) => boolean
): SplitPart[] {
  return split.parts.filter(isLive)
}

/**
 * After an unsplit, what the screen shows: the room when focus is in it, else the person's own
 * things. Nothing closes and no room changes.
 */
export function screenAfterUnsplit(
  split: Pick<OutsideSplit, 'parts'>,
  focusInRoom: boolean
): { kind: 'own' } | { kind: 'room'; chat: ChatKey } {
  const room = splitRoom(split)
  return room && focusInRoom ? { kind: 'room', chat: room } : { kind: 'own' }
}

function parsePart(raw: unknown): SplitPart | null {
  if (typeof raw !== 'object' || raw === null || !('kind' in raw)) {
    return null
  }
  if (raw.kind === 'tab' && 'tabId' in raw && typeof raw.tabId === 'string' && raw.tabId) {
    return { kind: 'tab', tabId: raw.tabId }
  }
  return raw.kind === 'room' && 'chat' in raw && isChatKey(raw.chat)
    ? { kind: 'room', chat: raw.chat }
    : null
}

/** A saved split, or null when it is not one. */
export function parseOutsideSplit(raw: unknown): OutsideSplit | null {
  if (typeof raw !== 'object' || raw === null || !('id' in raw) || typeof raw.id !== 'string') {
    return null
  }
  const parts =
    'parts' in raw && Array.isArray(raw.parts)
      ? raw.parts.map(parsePart).filter((part) => part !== null)
      : []
  const direction = 'direction' in raw && raw.direction === 'column' ? 'column' : 'row'
  return parts.length >= 2 && parts.length <= MAX_SPLIT_PARTS
    ? { id: raw.id, direction, parts }
    : null
}

/** A part as the screen draws it: the room's card, or the pane an own tab's card draws. */
export type PlacedPart =
  | { kind: 'room'; chat: ChatKey }
  | { kind: 'tab'; tabId: string; groupId: string }

/**
 * The parts the screen can draw now, first to last. A room draws while it is the room in the
 * workspace's room panes (`roomChat`). An own tab draws its pane, unless the tab is gone, sits in
 * a room pane, or shares its pane with a part before it (one pane draws once).
 */
export function placeSplitParts(input: {
  split: Pick<OutsideSplit, 'parts'>
  roomChat: ChatKey | null
  roomPanes: readonly string[]
  groupOfTab: (tabId: string) => string | undefined
}): PlacedPart[] {
  const used = new Set(input.roomPanes)
  const placed: PlacedPart[] = []
  for (const part of input.split.parts) {
    if (part.kind === 'room') {
      if (part.chat === input.roomChat) {
        placed.push(part)
      }
      continue
    }
    const groupId = input.groupOfTab(part.tabId)
    if (groupId && !used.has(groupId)) {
      used.add(groupId)
      placed.push({ kind: 'tab', tabId: part.tabId, groupId })
    }
  }
  return placed
}
