import { create } from 'zustand'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'
import { parseTabTidy, type TabTidySaved } from './tab-tidy'

type TabTidyState = TabTidySaved & {
  set: (next: Partial<TabTidySaved>) => void
}

const shared = createSharedLocalJson({
  key: 'forca.tab-tidy.v1',
  parse: parseTabTidy,
  delayMs: 300,
  // Each choice merges on its own, so two windows changing different ones keep both.
  split: (path) => path.length === 0
})

/** Forca fork: how the sidebar's tab lists are sorted and grouped, and auto-tidy. */
export const useTabTidy = create<TabTidyState>((set) => ({
  ...shared.load(),
  set: (next) => {
    set(next)
    shared.save()
  }
}))

shared.connect(
  () => {
    const { sort, group, autoCloseAfter } = useTabTidy.getState()
    return { sort, group, autoCloseAfter }
  },
  (value) => useTabTidy.setState(value)
)
