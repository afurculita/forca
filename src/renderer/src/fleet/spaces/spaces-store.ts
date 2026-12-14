import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import {
  parseSpacesSaved,
  toggleDocked,
  type SleepAfter,
  type SpaceId,
  type SpacesSaved
} from './spaces-model'

const STORAGE_KEY = 'forca.spaces.v1'

type SpacesState = SpacesSaved & {
  /** Window only: the space on screen. Null follows the active workspace's project. */
  current: SpaceId | null
  /** Window only: when each space was last left, for sleeping tabs. */
  leftAt: Record<SpaceId, number>
  setOn: (on: boolean) => void
  toggleDocked: (spaces: readonly SpaceId[], id: SpaceId) => void
  setSleepAfter: (value: SleepAfter) => void
  setNeedsYou: (on: boolean) => void
  /** The space on screen changed: note when the old one was left and the new one's workspace. */
  enter: (space: SpaceId, worktreeId: string | null, now: number) => void
}

function saved(state: SpacesState): SpacesSaved {
  const { on, docked, lastWorktree, sleepAfter, needsYou, finishedAfterMs } = state
  return { on, docked, lastWorktree, sleepAfter, needsYou, finishedAfterMs }
}

/** Forca fork: spaces mode and its options, kept in localStorage. */
export const useSpaces = create<SpacesState>((set, get) => {
  const update = (change: Partial<SpacesState>): void => {
    set(change)
    writeLocalJson(STORAGE_KEY, saved(get()))
  }
  return {
    ...parseSpacesSaved(readLocalJson(STORAGE_KEY)),
    current: null,
    leftAt: {},
    setOn: (on) => update({ on }),
    toggleDocked: (spaces, id) => update({ docked: toggleDocked(get().docked, spaces, id) }),
    setSleepAfter: (sleepAfter) => update({ sleepAfter }),
    setNeedsYou: (needsYou) => update({ needsYou }),
    enter: (space, worktreeId, now) => {
      const { current, leftAt, lastWorktree } = get()
      const nextLeftAt = { ...leftAt }
      if (current && current !== space) {
        nextLeftAt[current] = now
      }
      delete nextLeftAt[space]
      const remember = worktreeId && lastWorktree[space] !== worktreeId
      if (current === space && !remember) {
        return
      }
      set({ current: space, leftAt: nextLeftAt })
      if (remember) {
        update({ lastWorktree: { ...lastWorktree, [space]: worktreeId } })
      }
    }
  }
})
