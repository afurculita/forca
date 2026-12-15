import { create } from 'zustand'
import type { SpaceId } from '../../spaces/spaces-model'
import type { SpaceTabRef } from './space-tab-pins'

/**
 * Window only: each space's side pane, open or not, full width or not, and the pinned tab it
 * shows (null shows the space folder's own tabs).
 */
type SpacePaneState = {
  open: Record<SpaceId, boolean>
  full: Record<SpaceId, boolean>
  shown: Record<SpaceId, SpaceTabRef | null>
  setOpen: (space: SpaceId, open: boolean) => void
  setFull: (space: SpaceId, full: boolean) => void
  setShown: (space: SpaceId, tab: SpaceTabRef | null) => void
}

export const useSpacePane = create<SpacePaneState>((set, get) => ({
  open: {},
  full: {},
  shown: {},
  setOpen: (space, open) => {
    if (Boolean(get().open[space]) !== open) {
      set({
        open: { ...get().open, [space]: open },
        ...(open ? {} : { full: { ...get().full, [space]: false } })
      })
    }
  },
  setFull: (space, full) => set({ full: { ...get().full, [space]: full } }),
  setShown: (space, tab) => {
    const now = get().shown[space] ?? null
    if (now?.worktreeId !== tab?.worktreeId || now?.tabId !== tab?.tabId) {
      set({ shown: { ...get().shown, [space]: tab } })
    }
  }
}))
