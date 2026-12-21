// Forca fork (fleet/plans/rooms-simplify.md rule 3, step 5): the pane a button asks for a new tab
// from, before placeNewTab (room-placement-model.ts) gives it a home. Pure.

/**
 * The pane the Start box's "+" menu opens for, which is where the new tab goes: the picked row's
 * pane, else the focused one. A room's chat pane hands it to the room's right side.
 */
export function startBoxPane({
  focused,
  targetGroup,
  room
}: {
  focused: string | null
  targetGroup?: string
  room: { left: string; right: string } | null
}): string | null {
  const pane = targetGroup ?? focused
  return room && pane === room.left ? room.right : pane
}

/**
 * The part an emulator asked for from pane `from` opens in, inside the room on screen: `from` when
 * it is a part, else the focused part, else the main right pane. Null from outside the room.
 */
export function pickRoomEmulatorPane(input: {
  rightPanes: readonly string[]
  left: string
  right: string
  from: string
  focused: string | null
}): string | null {
  const { rightPanes, left, right, from, focused } = input
  if (rightPanes.includes(from)) {
    return from
  }
  if (from !== left) {
    return null
  }
  return focused && rightPanes.includes(focused) ? focused : right
}
