import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import {
  moveDocked,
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
  /** Window only: browser pages put to sleep, so the tree can mark them. */
  asleep: ReadonlySet<string>
  /** Window only: a swipe over the sidebar in progress (1 = next space), for its slide. */
  swipe: { direction: 1 | -1; progress: number } | null
  setSwipe: (swipe: { direction: 1 | -1; progress: number } | null) => void
  setOn: (on: boolean) => void
  toggleDocked: (spaces: readonly SpaceId[], id: SpaceId) => void
  moveDocked: (spaces: readonly SpaceId[], id: SpaceId, direction: 1 | -1) => void
  setFinishedAfterMs: (ms: number) => void
  setSwipeOn: (on: boolean) => void
  setSleepAfter: (value: SleepAfter) => void
  setNeedsYou: (on: boolean) => void
  /** The space on screen changed: note when the old one was left and the new one's workspace. */
  enter: (space: SpaceId, worktreeId: string | null, now: number) => void
  markAsleep: (pageIds: readonly string[]) => void
  markAwake: (pageIds: readonly string[]) => void
}

function saved(state: SpacesState): SpacesSaved {
  const { on, docked, lastWorktree, sleepAfter, needsYou, finishedAfterMs, swipeOn } = state
  return { on, docked, lastWorktree, sleepAfter, needsYou, finishedAfterMs, swipeOn }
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
    asleep: new Set(),
    swipe: null,
    setSwipe: (swipe) => set({ swipe }),
    setOn: (on) => update({ on }),
    toggleDocked: (spaces, id) => update({ docked: toggleDocked(get().docked, spaces, id) }),
    moveDocked: (spaces, id, direction) =>
      update({ docked: moveDocked(get().docked, spaces, id, direction) }),
    setFinishedAfterMs: (finishedAfterMs) => update({ finishedAfterMs }),
    setSwipeOn: (swipeOn) => update({ swipeOn }),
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
    },
    markAsleep: (pageIds) => {
      if (pageIds.length > 0) {
        set({ asleep: new Set([...get().asleep, ...pageIds]) })
      }
    },
    markAwake: (pageIds) => {
      const asleep = get().asleep
      if (pageIds.some((id) => asleep.has(id))) {
        set({ asleep: new Set([...asleep].filter((id) => !pageIds.includes(id))) })
      }
    }
  }
})
