import { create } from 'zustand'
import type { BrowserViewportPresetId } from '../../../../../shared/browser/workspaces/browser-workspace-types'

// Forca fork (LOCAL-278): the "Screen sizes" views open in this window. Kept in memory only: after
// a restart the size tabs stay, at their widths, but no longer scale, scroll or reload together.

export type ScreenSizesView = {
  worktreeId: string
  /** The page the view was opened from; it keeps its own width. */
  sourcePageId: string
  /** One per width, narrowest first: the browser tab and its page. */
  sizes: { browserTabId: string; pageId: string; presetId: BrowserViewportPresetId }[]
}

export const useScreenSizesStore = create<{ byPage: Record<string, ScreenSizesView> }>(() => ({
  byPage: {}
}))

/** Size pages scale down to fit their pane instead of scrolling sideways. */
const fitPageIds = new Set<string>()

/** Read by Orca's viewport sizing (a Forca seam) on each layout, so it stays a plain lookup. */
export function isScreenSizesFitPage(browserPageId: string): boolean {
  return fitPageIds.has(browserPageId)
}

export function markScreenSizesFitPage(browserPageId: string): void {
  fitPageIds.add(browserPageId)
}

export function viewPageIds(view: ScreenSizesView): string[] {
  return [view.sourcePageId, ...view.sizes.map((size) => size.pageId)]
}

export function addScreenSizesView(view: ScreenSizesView): void {
  useScreenSizesStore.setState((state) => {
    const byPage = { ...state.byPage }
    for (const pageId of viewPageIds(view)) {
      byPage[pageId] = view
    }
    return { byPage }
  })
}

export function removeScreenSizesView(view: ScreenSizesView): void {
  for (const size of view.sizes) {
    fitPageIds.delete(size.pageId)
  }
  useScreenSizesStore.setState((state) => {
    const byPage = { ...state.byPage }
    for (const pageId of viewPageIds(view)) {
      if (byPage[pageId] === view) {
        delete byPage[pageId]
      }
    }
    return { byPage }
  })
}

export function useScreenSizesView(browserPageId: string): ScreenSizesView | null {
  return useScreenSizesStore((state) => state.byPage[browserPageId] ?? null)
}
