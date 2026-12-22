// Forca fork: the quick commands a project marks as its dev apps, started together and shared with
// every chat (fleet/plans/sidebar-commands.md), and whether the sidebar's run list is folded.
// Kept in localStorage, so every window and every chat sees the same set.
import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.sidebarCommands.devApps.v1'

type Saved = {
  /** Quick command keys marked as dev apps, per project (repo id). */
  byRepo: Record<string, string[]>
  /** The run list shows only its one-line summary. */
  folded: boolean
}

type DevAppsState = Saved & {
  toggle: (repoId: string, commandKey: string) => void
  setFolded: (folded: boolean) => void
}

export function parseDevApps(raw: unknown): Saved {
  const saved: Saved = { byRepo: {}, folded: false }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return saved
  }
  const record = raw as Record<string, unknown>
  saved.folded = record.folded === true
  const byRepo = record.byRepo
  if (byRepo && typeof byRepo === 'object' && !Array.isArray(byRepo)) {
    for (const [repoId, keys] of Object.entries(byRepo)) {
      if (Array.isArray(keys)) {
        const clean = keys.filter((key): key is string => typeof key === 'string')
        if (clean.length > 0) {
          saved.byRepo[repoId] = clean
        }
      }
    }
  }
  return saved
}

const saved = createSharedLocalJson<Saved>({
  key: STORAGE_KEY,
  parse: parseDevApps,
  // One entry per project, so two windows changing different projects keep both changes.
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'byRepo')
})

export const useDevApps = create<DevAppsState>((set, get) => ({
  ...saved.load(),
  toggle: (repoId, commandKey) => {
    const current = get().byRepo[repoId] ?? []
    const next = current.includes(commandKey)
      ? current.filter((key) => key !== commandKey)
      : [...current, commandKey]
    const byRepo = { ...get().byRepo }
    if (next.length > 0) {
      byRepo[repoId] = next
    } else {
      delete byRepo[repoId]
    }
    set({ byRepo })
    saved.save()
  },
  setFolded: (folded) => {
    set({ folded })
    saved.save()
  }
}))

saved.connect(
  () => {
    const { byRepo, folded } = useDevApps.getState()
    return { byRepo, folded }
  },
  (value) => useDevApps.setState(value)
)

const NO_KEYS: readonly string[] = []

export function useDevAppKeys(repoId: string | null): readonly string[] {
  return useDevApps((state) => (repoId ? (state.byRepo[repoId] ?? NO_KEYS) : NO_KEYS))
}
