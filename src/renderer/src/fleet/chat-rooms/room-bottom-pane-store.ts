import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.chatRooms.bottomPane.v1'

/** A workspace's bottom pane in rooms: the pane "Add bottom pane" made, and whether ⌘J folded it. */
export type RoomBottomPane = { groupId: string; folded?: true }

type BottomPaneState = {
  byWorkspace: Record<string, RoomBottomPane>
  /** Null forgets the workspace's bottom pane. */
  set: (worktreeId: string, entry: RoomBottomPane | null) => void
}

function parseBottomPanes(raw: unknown): Record<string, RoomBottomPane> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const byWorkspace: Record<string, RoomBottomPane> = {}
  for (const [worktreeId, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object') {
      continue
    }
    const groupId: unknown = Reflect.get(value, 'groupId')
    if (typeof groupId === 'string' && groupId.length > 0) {
      byWorkspace[worktreeId] =
        Reflect.get(value, 'folded') === true ? { groupId, folded: true } : { groupId }
    }
  }
  return byWorkspace
}

const saved = createSharedLocalJson<Record<string, RoomBottomPane>>({
  key: STORAGE_KEY,
  parse: parseBottomPanes,
  // One entry per workspace, so two windows working in different workspaces don't overwrite each other.
  split: (path) => path.length === 0
})

/**
 * Forca fork: each workspace's room bottom pane (fleet/plans/shared-tabs.md, step 6). Splits
 * belong to the workspace, so every room there shares it. Kept in localStorage (every window).
 */
export const useRoomBottomPane = create<BottomPaneState>((set, get) => ({
  byWorkspace: saved.load(),
  set: (worktreeId, entry) => {
    const byWorkspace = { ...get().byWorkspace }
    if (entry) {
      byWorkspace[worktreeId] = entry
    } else {
      delete byWorkspace[worktreeId]
    }
    set({ byWorkspace })
    saved.save()
  }
}))

saved.connect(
  () => useRoomBottomPane.getState().byWorkspace,
  (byWorkspace) => useRoomBottomPane.setState({ byWorkspace })
)
