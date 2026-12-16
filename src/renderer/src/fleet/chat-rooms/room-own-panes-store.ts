import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.chatRooms.roomPanes.v1'

type RoomPanesState = {
  /** Per chat key: the right-side panes made while that chat was on screen, which only it shows. */
  byRoom: Record<string, string[]>
  claim: (chat: string, groupIds: readonly string[]) => void
  /** Forgets panes that are gone, or that every room now shows. */
  release: (groupIds: readonly string[]) => void
}

function parseRoomPanes(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const byRoom: Record<string, string[]> = {}
  for (const [chat, value] of Object.entries(raw)) {
    const ids = Array.isArray(value)
      ? value.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : []
    if (ids.length > 0) {
      byRoom[chat] = ids
    }
  }
  return byRoom
}

const saved = createSharedLocalJson<Record<string, string[]>>({
  key: STORAGE_KEY,
  parse: parseRoomPanes,
  // One entry per room, so two windows changing different rooms don't overwrite each other.
  split: (path) => path.length === 0
})

/**
 * Forca fork: each room's own splits (fleet/plans/shared-tabs.md, step 7). A pane made while a room
 * is on screen is that room's; the main right pane and older panes are every room's. Kept in
 * localStorage (every window).
 */
export const useRoomOwnPanes = create<RoomPanesState>((set, get) => ({
  byRoom: saved.load(),
  claim: (chat, groupIds) => {
    const current = get().byRoom[chat] ?? []
    const added = groupIds.filter((id) => !current.includes(id))
    if (added.length === 0) {
      return
    }
    set({ byRoom: { ...get().byRoom, [chat]: [...current, ...added] } })
    saved.save()
  },
  release: (groupIds) => {
    const gone = new Set(groupIds)
    let changed = false
    const byRoom: Record<string, string[]> = {}
    for (const [chat, ids] of Object.entries(get().byRoom)) {
      const kept = ids.filter((id) => !gone.has(id))
      changed ||= kept.length !== ids.length
      if (kept.length > 0) {
        byRoom[chat] = kept
      }
    }
    if (changed) {
      set({ byRoom })
      saved.save()
    }
  }
}))

saved.connect(
  () => useRoomOwnPanes.getState().byRoom,
  (byRoom) => useRoomOwnPanes.setState({ byRoom })
)
