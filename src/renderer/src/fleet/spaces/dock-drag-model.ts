import { dockedSpaces, type SpaceId } from './spaces-model'

/** Where a dragged project would land: a slot in the dock, or off it (unpin). */
export type DockTarget = { kind: 'slot'; index: number } | { kind: 'off' }

/** The slot under the pointer: slots sit `pitch` apart, starting at `firstCenter`. */
export function dockSlotAt(x: number, firstCenter: number, pitch: number, slots: number): number {
  if (slots <= 1 || pitch <= 0) {
    return 0
  }
  return Math.max(0, Math.min(slots - 1, Math.round((x - firstCenter) / pitch)))
}

/** The dock with `id` moved to `index`, or put there when it was not in the dock. */
export function dockPreview(dock: readonly SpaceId[], id: SpaceId, index: number): SpaceId[] {
  const rest = dock.filter((entry) => entry !== id)
  rest.splice(Math.max(0, Math.min(index, rest.length)), 0, id)
  return rest
}

/**
 * The pinned list after dropping `id` at `index` of the dock as shown: it is pinned there, and the
 * other pins keep their order. Pins the dock does not show (a project on another host) stay last.
 */
export function dropOnDock(input: {
  docked: readonly SpaceId[] | null
  spaces: readonly SpaceId[]
  dock: readonly SpaceId[]
  id: SpaceId
  index: number
}): SpaceId[] {
  const pinned = dockedSpaces(input.docked, input.spaces)
  const order = dockPreview(input.dock, input.id, input.index).filter(
    (entry) => entry === input.id || pinned.includes(entry)
  )
  return [...order, ...pinned.filter((entry) => !order.includes(entry))]
}

/** The pinned list without `id`. */
export function unpinFromDock(
  docked: readonly SpaceId[] | null,
  spaces: readonly SpaceId[],
  id: SpaceId
): SpaceId[] {
  return dockedSpaces(docked, spaces).filter((entry) => entry !== id)
}
