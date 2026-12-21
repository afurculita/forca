// Forca fork: the parts of a room's right side (fleet/plans/simple-screens.md, "Inside a room",
// build step 3). Each part is a pane with its own tab row. These rules are pure; room-parts.ts
// reads the app's state for them.

/** A room's right side has at most this many parts. */
export const MAX_ROOM_PARTS = 3

/** Whether the room can take one more part. */
export function canAddRoomPart(parts: readonly string[]): boolean {
  return parts.length < MAX_ROOM_PARTS
}

/**
 * Whether a tab dragged out of `from` may make a new pane beside `to`. A room on screen keeps its
 * tabs among its parts: one of its tabs never makes a pane beside the chat on the left. A page
 * room's parent (its `root` pane) stays alone on the left: nothing splits it. And a new part beside
 * one of its parts only fits while it has fewer than three.
 */
export function roomSplitAllowed(input: {
  from: string
  to: string
  left: string
  parts: readonly string[]
  root?: string | null
}): boolean {
  const { from, to, left, parts, root } = input
  if ((parts.includes(from) && to === left) || to === root) {
    return false
  }
  return !parts.includes(to) || canAddRoomPart(parts)
}

/**
 * The part whose tabs a part's "Put back" joins: the one before it, or the one after for the
 * first part. Null when it is the only part, or not a part.
 */
export function putBackTarget(parts: readonly string[], groupId: string): string | null {
  const index = parts.indexOf(groupId)
  if (index === -1) {
    return null
  }
  return parts[index - 1] ?? parts[index + 1] ?? null
}

/** Why "Show too" cannot give a tab its own part: the room is full, or the tab has one already. */
export type ShowTooBlock = 'full' | 'alone'

/**
 * "Show too" (or ⌥-click) on a room's row gives that tab its own new part at the end of the right
 * side. Null when it can; else why not. `from` is the tab's pane, and `tabsInFrom` how many of the
 * room's tabs that pane shows.
 */
export function showTooBlock(input: {
  parts: readonly string[]
  from: string
  tabsInFrom: number
}): ShowTooBlock | null {
  const { parts, from, tabsInFrom } = input
  if (parts.includes(from) && tabsInFrom <= 1) {
    return 'alone'
  }
  return canAddRoomPart(parts) ? null : 'full'
}
