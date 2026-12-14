import { create } from 'zustand'
import type { SpaceId } from '../../spaces/spaces-model'

/** Window only: each space's side pane, open or not, and full width or not. */
type SpacePaneState = {
  open: Record<SpaceId, boolean>
  full: Record<SpaceId, boolean>
  setOpen: (space: SpaceId, open: boolean) => void
  setFull: (space: SpaceId, full: boolean) => void
}

export const useSpacePane = create<SpacePaneState>((set, get) => ({
  open: {},
  full: {},
  setOpen: (space, open) => {
    if (Boolean(get().open[space]) !== open) {
      set({
        open: { ...get().open, [space]: open },
        ...(open ? {} : { full: { ...get().full, [space]: false } })
      })
    }
  },
  setFull: (space, full) => set({ full: { ...get().full, [space]: full } })
}))
