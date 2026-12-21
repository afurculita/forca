import type { TabGroup } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatRoomData } from './chat-room-model'
import type { Placement, PlaceState } from './room-placement-model'

// Forca fork (fleet/plans/rooms-simplify.md, step 6b): a page room's parent draws in a root pane,
// a part on the left of the room's right side that holds rooms' parents only (room-root-model.ts).

/** Every room's saved parent: the only tabs a root pane holds. */
export function roomRootIds(data: Pick<ChatRoomData, 'rooms'>): Set<string> {
  return new Set(Object.values(data.rooms).flatMap((entry) => entry?.rootTabId ?? []))
}

/** Whether a pane is a root pane: it holds rooms' parents and nothing else. */
export function isRootPane(
  group: Pick<TabGroup, 'tabOrder'> | undefined,
  roots: ReadonlySet<string>
): boolean {
  return !!group && group.tabOrder.length > 0 && group.tabOrder.every((id) => roots.has(id))
}

/**
 * placeNewTab's last rule: a root pane holds only rooms' parents, so a new tab bound for one (a
 * link in a page room's parent, its pane's "+", an agent's view) goes to the room's right pane,
 * and one that landed there moves there.
 */
export function outOfRootPane(placement: Placement, state: PlaceState): Placement {
  const right = state.rooms.panes[state.worktreeId]?.right
  const roots = roomRootIds(state.rooms)
  const landed = state.landed?.tab.id
  if (!right || roots.size === 0 || placement.action !== 'create' || roots.has(landed ?? '')) {
    return placement
  }
  const rootPane = (id: string | null | undefined): boolean => {
    const order = state.groups.find((group) => group.id === id)?.tabOrder ?? []
    return isRootPane({ tabOrder: order.filter((tabId) => tabId !== landed) }, roots)
  }
  const pane = rootPane(placement.pane) ? right : placement.pane
  const move = placement.move ?? (rootPane(state.landed?.pane) ? right : undefined)
  return { ...placement, pane, ...(move ? { move } : {}) }
}
