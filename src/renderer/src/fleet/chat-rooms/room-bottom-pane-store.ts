import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.chatRooms.bottomPane.v2'

/**
 * A room's bottom pane: the pane "Add bottom pane" made, and whether ⌘J folded it. `ratio`: the
 * top's share of its split, kept for when the pane is made again (step 7).
 */
export type RoomBottomPane = { groupId: string; folded?: true; ratio?: number }

type BottomPaneState = {
  /** Per chat key. */
  byRoom: Record<string, RoomBottomPane>
  /** Null forgets the room's bottom pane. */
  set: (chat: string, entry: RoomBottomPane | null) => void
}

function parseBottomPanes(raw: unknown): Record<string, RoomBottomPane> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const byRoom: Record<string, RoomBottomPane> = {}
  for (const [chat, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object') {
      continue
    }
    const groupId: unknown = Reflect.get(value, 'groupId')
    if (typeof groupId === 'string' && groupId.length > 0) {
      const ratio: unknown = Reflect.get(value, 'ratio')
      byRoom[chat] = {
        groupId,
        ...(Reflect.get(value, 'folded') === true ? { folded: true } : {}),
        ...(typeof ratio === 'number' && ratio > 0 && ratio < 1 ? { ratio } : {})
      }
    }
  }
  return byRoom
}

const saved = createSharedLocalJson<Record<string, RoomBottomPane>>({
  key: STORAGE_KEY,
  parse: parseBottomPanes,
  // One entry per room, so two windows changing different rooms don't overwrite each other.
  split: (path) => path.length === 0
})

/**
 * Forca fork: each room's bottom pane (fleet/plans/shared-tabs.md, steps 6 and 7). It is one of the
 * room's own splits, so other rooms don't show it. Kept in localStorage (every window).
 */
export const useRoomBottomPane = create<BottomPaneState>((set, get) => ({
  byRoom: saved.load(),
  set: (chat, entry) => {
    const byRoom = { ...get().byRoom }
    if (entry) {
      byRoom[chat] = entry
    } else {
      delete byRoom[chat]
    }
    set({ byRoom })
    saved.save()
  }
}))

saved.connect(
  () => useRoomBottomPane.getState().byRoom,
  (byRoom) => useRoomBottomPane.setState({ byRoom })
)
