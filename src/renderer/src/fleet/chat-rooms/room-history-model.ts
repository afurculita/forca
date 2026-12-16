/**
 * A room's history: the views the person looked at, oldest first, and where they are in it
 * (fleet/plans/room-tree.md, step 5). Back and forward skip views that are closed.
 */
export type RoomHistory = { readonly ids: readonly string[]; readonly at: number }

export const EMPTY_ROOM_HISTORY: RoomHistory = { ids: [], at: -1 }

/** How many views a room remembers. */
const MAX_VIEWS = 50

/** Looking at a view drops what was ahead of the current place, as a browser does. */
export function visitRoomView(history: RoomHistory, tabId: string): RoomHistory {
  if (history.ids[history.at] === tabId) {
    return history
  }
  const ids = [...history.ids.slice(0, history.at + 1), tabId].slice(-MAX_VIEWS)
  return { ids, at: ids.length - 1 }
}

/** One step back (-1) or forward (1) to a view that can still be shown. Null when there is none. */
export function stepRoomHistory(
  history: RoomHistory,
  direction: 1 | -1,
  canShow: (tabId: string) => boolean
): { history: RoomHistory; tabId: string } | null {
  for (let at = history.at + direction; at >= 0 && at < history.ids.length; at += direction) {
    const tabId = history.ids[at]
    if (tabId !== undefined && canShow(tabId)) {
      return { history: { ids: history.ids, at }, tabId }
    }
  }
  return null
}
