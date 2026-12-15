import { create } from 'zustand'
import { useAppStore } from '@/store'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'
import { keptPageIds, parseKeepLoaded, setKept, type KeepLoadedSaved } from './keep-loaded'

type KeepLoadedState = KeepLoadedSaved & {
  set: (browserTabId: string, on: boolean) => void
}

// One entry per tab, so windows saving at once keep each other's choices.
const shared = createSharedLocalJson({
  key: 'forca.keep-loaded.v1',
  parse: parseKeepLoaded,
  delayMs: 300,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'kept')
})

/** Forca fork: browser tabs kept loaded, saved in localStorage. */
export const useKeepLoaded = create<KeepLoadedState>((set, get) => ({
  ...shared.load(),
  set: (browserTabId, on) => {
    set({ kept: setKept(get().kept, browserTabId, on) })
    shared.save()
  }
}))

shared.connect(
  () => ({ kept: useKeepLoaded.getState().kept }),
  (value) => useKeepLoaded.setState(value)
)

/** Seam in Memory Saver's veto: a kept page is never freed. */
export function isBrowserPageKeptLoaded(pageId: string): boolean {
  const kept = useKeepLoaded.getState().kept
  const pagesByTab = useAppStore.getState().browserPagesByWorkspace
  return keptPageIds(kept, pagesByTab).includes(pageId)
}
