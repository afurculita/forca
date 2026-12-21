import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.chatRooms.sharedFold.v1'

type SharedFoldState = {
  /** Keys of the sidebar Shared groups that are folded to a count. */
  folded: Record<string, true>
  toggle: (groupId: string) => void
}

function parseFolded(raw: unknown): Record<string, true> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const folded: Record<string, true> = {}
  for (const [groupId, value] of Object.entries(raw)) {
    if (value === true) {
      folded[groupId] = true
    }
  }
  return folded
}

const saved = createSharedLocalJson<Record<string, true>>({
  key: STORAGE_KEY,
  parse: parseFolded,
  // One entry per group, so two windows folding different groups don't overwrite each other.
  split: (path) => path.length === 0
})

/** Forca fork: which sidebar Shared groups are folded, kept in localStorage (every window). */
export const useSharedStripFold = create<SharedFoldState>((set, get) => ({
  folded: saved.load(),
  toggle: (groupId) => {
    const folded = { ...get().folded }
    if (folded[groupId]) {
      delete folded[groupId]
    } else {
      folded[groupId] = true
    }
    set({ folded })
    saved.save()
  }
}))

saved.connect(
  () => useSharedStripFold.getState().folded,
  (folded) => useSharedStripFold.setState({ folded })
)

export function useSharedSectionFolded(groupId: string): boolean {
  return useSharedStripFold((s) => s.folded[groupId] === true)
}
