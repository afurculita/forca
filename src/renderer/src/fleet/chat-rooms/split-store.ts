import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import { parseOutsideSplit, type OutsideSplit } from './outside-split-model'

const STORAGE_KEY = 'forca.splits.v1'

type SavedSplits = { byWorktree: Partial<Record<string, OutsideSplit[]>> }

function parseSavedSplits(raw: unknown): SavedSplits {
  const byWorktree: Partial<Record<string, OutsideSplit[]>> = {}
  const stored =
    typeof raw === 'object' && raw !== null && 'byWorktree' in raw ? raw.byWorktree : null
  if (typeof stored === 'object' && stored !== null) {
    for (const [worktreeId, value] of Object.entries(stored)) {
      const splits = Array.isArray(value)
        ? value.map(parseOutsideSplit).filter((split) => split !== null)
        : []
      if (splits.length > 0) {
        byWorktree[worktreeId] = splits
      }
    }
  }
  return { byWorktree }
}

// One entry per workspace, so windows saving at once keep each other's.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSavedSplits,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'byWorktree'),
  delayMs: 300
})

type SplitState = SavedSplits & {
  /** Adds the split, or replaces the one with its id. */
  saveSplit: (worktreeId: string, split: OutsideSplit) => void
  /** Forgets the split. Closes nothing. */
  removeSplit: (worktreeId: string, id: string) => void
}

/**
 * Forca fork: each workspace's outside splits (outside-split-model.ts), first made first, kept in
 * localStorage like the screen itself (screen-store.ts), so a split comes back after a restart.
 */
export const useSplits = create<SplitState>((set, get) => ({
  ...saved.load(),
  saveSplit: (worktreeId, split) => {
    const current = get().byWorktree[worktreeId] ?? []
    const index = current.findIndex((entry) => entry.id === split.id)
    const next =
      index === -1 ? [...current, split] : current.map((entry, i) => (i === index ? split : entry))
    set({ byWorktree: { ...get().byWorktree, [worktreeId]: next } })
    saved.save()
  },
  removeSplit: (worktreeId, id) => {
    const current = get().byWorktree[worktreeId] ?? []
    if (!current.some((entry) => entry.id === id)) {
      return
    }
    const next = current.filter((entry) => entry.id !== id)
    const byWorktree = { ...get().byWorktree }
    if (next.length > 0) {
      byWorktree[worktreeId] = next
    } else {
      delete byWorktree[worktreeId]
    }
    set({ byWorktree })
    saved.save()
  }
}))

saved.connect(
  () => ({ byWorktree: useSplits.getState().byWorktree }),
  (value) => useSplits.setState(value)
)

/** A workspace's saved split by id, or null. */
export function findSplit(worktreeId: string, id: string): OutsideSplit | null {
  return useSplits.getState().byWorktree[worktreeId]?.find((split) => split.id === id) ?? null
}
