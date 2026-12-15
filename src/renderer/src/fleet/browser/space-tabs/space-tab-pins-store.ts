import { create } from 'zustand'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'
import type { SpaceId } from '../../spaces/spaces-model'
import {
  parseSpaceTabPins,
  pinTab,
  unpinTab,
  type SpaceTabPinsSaved,
  type SpaceTabRef
} from './space-tab-pins'

type SpaceTabPinsState = SpaceTabPinsSaved & {
  pin: (space: SpaceId, tab: SpaceTabRef) => void
  unpin: (tab: SpaceTabRef) => void
}

// One entry per space, so windows saving at once keep each other's pins.
const shared = createSharedLocalJson({
  key: 'forca.space-tab-pins.v1',
  parse: parseSpaceTabPins,
  delayMs: 300,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'pins')
})

/** Forca fork: tabs of any kind pinned as space tabs, kept in localStorage. */
export const useSpaceTabPins = create<SpaceTabPinsState>((set, get) => ({
  ...shared.load(),
  pin: (space, tab) => {
    set({ pins: pinTab(get().pins, space, tab) })
    shared.save()
  },
  unpin: (tab) => {
    set({ pins: unpinTab(get().pins, tab) })
    shared.save()
  }
}))

shared.connect(
  () => ({ pins: useSpaceTabPins.getState().pins }),
  (value) => useSpaceTabPins.setState(value)
)
