import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  moveDocked,
  parseSpacesSaved,
  toggleDocked,
  type SleepAfter,
  type SpaceId,
  type SpacesSaved
} from './spaces-model'
import { dropOnDock, unpinFromDock } from './dock-drag-model'
import type { ChatFilter } from './space-chat-filter'
import { moveSpaceSection, showSpaceSection, type SpaceSectionId } from './space-sections'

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
  /** Window only: the "All spaces" sheet is open. */
  sheetOpen: boolean
  setSheetOpen: (open: boolean) => void
  /** Window only: the status badge's filter on the project on screen; switching project clears it. */
  chatFilter: ChatFilter | null
  setChatFilter: (filter: ChatFilter | null) => void
  /** Window only: the project whose Find icons review is open, from its right-click menu. */
  iconsFor: SpaceId | null
  setIconsFor: (id: SpaceId | null) => void
  /** Window only: bumped to ask the tree's filter box to take focus. */
  finderFocus: number
  /** Window only: the tree's filter box is on screen to take that focus. */
  finderShown: boolean
  setFinderShown: (shown: boolean) => void
  focusFinder: () => void
  toggleFolded: (groupId: string) => void
  setOn: (on: boolean) => void
  toggleDocked: (spaces: readonly SpaceId[], id: SpaceId) => void
  moveDocked: (spaces: readonly SpaceId[], id: SpaceId, direction: 1 | -1) => void
  /** A project dropped on the dock: pinned at `index` of the dock as shown (`dock`). */
  dropOnDock: (
    spaces: readonly SpaceId[],
    dock: readonly SpaceId[],
    id: SpaceId,
    index: number
  ) => void
  unpinFromDock: (spaces: readonly SpaceId[], id: SpaceId) => void
  setFinishedAfterMs: (ms: number) => void
  setSwipeOn: (on: boolean) => void
  setSidebarOnlyTabs: (on: boolean) => void
  setSleepAfter: (value: SleepAfter) => void
  setNeedsYou: (on: boolean) => void
  setLinksIn: (linksIn: SpacesSaved['linksIn']) => void
  setChatSort: (chatSort: SpacesSaved['chatSort']) => void
  setSheetView: (sheetView: SpacesSaved['sheetView']) => void
  showSection: (id: SpaceSectionId, shown: boolean) => void
  moveSection: (id: SpaceSectionId, direction: 1 | -1) => void
  /** The space on screen changed: note when the old one was left and the new one's workspace. */
  enter: (space: SpaceId, worktreeId: string | null, now: number) => void
  markAsleep: (pageIds: readonly string[]) => void
  markAwake: (pageIds: readonly string[]) => void
}

function saved(state: SpacesState): SpacesSaved {
  const { on, docked, lastWorktree, sleepAfter, needsYou, finishedAfterMs, swipeOn } = state
  const { foldedGroups, linksIn, chatSort, sheetView, sidebarOnlyTabs, sections } = state
  return {
    on,
    docked,
    lastWorktree,
    sleepAfter,
    needsYou,
    finishedAfterMs,
    swipeOn,
    sidebarOnlyTabs,
    foldedGroups,
    linksIn,
    chatSort,
    sheetView,
    sections
  }
}

// One entry per setting and per space's last workspace, so windows saving at once keep each other's.
const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSpacesSaved,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'lastWorktree')
})

/** Forca fork: spaces mode and its options, kept in localStorage. */
export const useSpaces = create<SpacesState>((set, get) => {
  const update = (change: Partial<SpacesState>): void => {
    set(change)
    shared.save()
  }
  return {
    ...shared.load(),
    current: null,
    leftAt: {},
    asleep: new Set(),
    swipe: null,
    setSwipe: (swipe) => set({ swipe }),
    sheetOpen: false,
    setSheetOpen: (sheetOpen) => set({ sheetOpen }),
    chatFilter: null,
    setChatFilter: (chatFilter) => set({ chatFilter }),
    iconsFor: null,
    setIconsFor: (iconsFor) => set({ iconsFor }),
    finderFocus: 0,
    finderShown: false,
    setFinderShown: (finderShown) => set({ finderShown }),
    focusFinder: () => set({ finderFocus: get().finderFocus + 1 }),
    toggleFolded: (groupId) => {
      const folded = get().foldedGroups
      update({
        foldedGroups: folded.includes(groupId)
          ? folded.filter((id) => id !== groupId)
          : [...folded, groupId]
      })
    },
    setOn: (on) => update({ on }),
    toggleDocked: (spaces, id) => update({ docked: toggleDocked(get().docked, spaces, id) }),
    moveDocked: (spaces, id, direction) =>
      update({ docked: moveDocked(get().docked, spaces, id, direction) }),
    dropOnDock: (spaces, dock, id, index) =>
      update({ docked: dropOnDock({ docked: get().docked, spaces, dock, id, index }) }),
    unpinFromDock: (spaces, id) => update({ docked: unpinFromDock(get().docked, spaces, id) }),
    setFinishedAfterMs: (finishedAfterMs) => update({ finishedAfterMs }),
    setSwipeOn: (swipeOn) => update({ swipeOn }),
    setSidebarOnlyTabs: (sidebarOnlyTabs) => update({ sidebarOnlyTabs }),
    setSleepAfter: (sleepAfter) => update({ sleepAfter }),
    setNeedsYou: (needsYou) => update({ needsYou }),
    setLinksIn: (linksIn) => update({ linksIn }),
    setChatSort: (chatSort) => update({ chatSort }),
    setSheetView: (sheetView) => update({ sheetView }),
    showSection: (id, shown) => update({ sections: showSpaceSection(get().sections, id, shown) }),
    moveSection: (id, direction) =>
      update({ sections: moveSpaceSection(get().sections, id, direction) }),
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
      set({
        current: space,
        leftAt: nextLeftAt,
        ...(current !== space ? { chatFilter: null } : {})
      })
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

shared.connect(
  () => saved(useSpaces.getState()),
  (value) => useSpaces.setState(value)
)
