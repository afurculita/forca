// Forca fork: which chats the user archived, and when. Kept in localStorage, one entry per chat,
// so windows archiving at once keep each other's.
import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.chatArchive.v1'

type Saved = {
  /** A chat's pane key -> when it was archived (ms). */
  archived: Record<string, number>
}

function parseSaved(value: unknown): Saved {
  const archived: Record<string, number> = {}
  const raw =
    typeof value === 'object' && value !== null
      ? (value as { archived?: unknown }).archived
      : undefined
  if (typeof raw === 'object' && raw !== null) {
    for (const [key, at] of Object.entries(raw)) {
      if (typeof at === 'number' && Number.isFinite(at)) {
        archived[key] = at
      }
    }
  }
  return { archived }
}

type ChatArchiveState = Saved & {
  archive: (paneKey: string, at?: number) => void
  unarchive: (paneKeys: readonly string[]) => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'archived')
})

export const useChatArchive = create<ChatArchiveState>((set, get) => ({
  ...shared.load(),
  archive: (paneKey, at = Date.now()) => {
    set({ archived: { ...get().archived, [paneKey]: at } })
    shared.save()
  },
  unarchive: (paneKeys) => {
    const archived = { ...get().archived }
    let changed = false
    for (const key of paneKeys) {
      if (key in archived) {
        delete archived[key]
        changed = true
      }
    }
    if (changed) {
      set({ archived })
      shared.save()
    }
  }
}))

shared.connect(
  () => ({ archived: useChatArchive.getState().archived }),
  (value) => useChatArchive.setState(value)
)
