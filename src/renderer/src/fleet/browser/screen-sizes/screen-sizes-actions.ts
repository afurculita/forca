import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { findPage } from '@/store/slices/browser/pages/browser-page-records'
import { applyBrowserViewportPreset } from '@/components/browser-pane/assemble-chrome/viewport/browser-viewport-preset-apply'
import {
  SCREEN_SIZE_PRESETS,
  evenSplitRatios,
  leafPath
} from '../../../../../shared/fleet/screen-sizes'
import {
  addScreenSizesView,
  markScreenSizesFitPage,
  removeScreenSizesView,
  useScreenSizesStore,
  viewPageIds,
  type ScreenSizesView
} from './screen-sizes-store'
import { whenPageShowsUrl } from './screen-sizes-layout'

// Forca fork (LOCAL-278): opens the page at each screen width in its own tab, in splits to the
// right of the page, then links them in main so they scroll and reload together.

const LAYOUT_WAIT_MS = 5_000

function screenSizesApi() {
  return window.api.fleet?.devServer.tabNetwork.screenSizes
}

/** The tab-group id holding browser tab `browserTabId`, or null. */
function groupOf(worktreeId: string, browserTabId: string): string | null {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  return (
    tabs.find((tab) => tab.contentType === 'browser' && tab.entityId === browserTabId)?.groupId ??
    null
  )
}

/** Opens the view for `browserPageId`. False when the page is gone, has no web address, or is in one. */
export function openScreenSizes(browserPageId: string): boolean {
  const state = useAppStore.getState()
  if (useScreenSizesStore.getState().byPage[browserPageId]) {
    return false
  }
  const page = findPage(state.browserPagesByWorkspace, browserPageId)
  const source = page
    ? (state.browserTabsByWorktree[page.worktreeId] ?? []).find(
        (tab) => tab.id === page.workspaceId
      )
    : undefined
  const sourceGroupId = page && source ? groupOf(page.worktreeId, source.id) : null
  if (!page || !source || !sourceGroupId || !/^https?:/.test(page.url)) {
    return false
  }
  const worktreeId = page.worktreeId
  const sizes: ScreenSizesView['sizes'] = []
  // Widest first: each split lands right next to the page, so the narrowest ends up nearest.
  for (const presetId of SCREEN_SIZE_PRESETS.toReversed()) {
    const tab = useAppStore.getState().createBrowserTab(worktreeId, page.url, {
      activate: true,
      // The same session as the page, so it is signed in the same way.
      sessionProfileId: source.sessionProfileId ?? null,
      sessionPartition: source.sessionPartition ?? null,
      browserRuntimeEnvironmentId: page.browserRuntimeEnvironmentId ?? null,
      split: { sourceGroupId, splitDirection: 'right' }
    })
    if (tab.activePageId) {
      markScreenSizesFitPage(tab.activePageId)
      sizes.unshift({ browserTabId: tab.id, pageId: tab.activePageId, presetId })
    }
  }
  evenOut(worktreeId, sourceGroupId, sizes.length)
  const view: ScreenSizesView = { worktreeId, sourcePageId: browserPageId, sizes }
  addScreenSizesView(view)
  void screenSizesApi()?.link(viewPageIds(view))
  for (const size of sizes) {
    // Main can size a page only once its guest exists.
    void whenPageShowsUrl(size.pageId).then((shown) => {
      if (shown) {
        applyBrowserViewportPreset(size.pageId, size.presetId)
      }
    })
  }
  return sizes.length > 0
}

/** Sets every pane to the same width once the splits are in the layout (they may land a tick later). */
function evenOut(worktreeId: string, sourceGroupId: string, count: number): void {
  const tryNow = (): boolean => {
    const store = useAppStore.getState()
    const layout = store.layoutByWorktree[worktreeId]
    const path = layout ? leafPath(layout, sourceGroupId) : null
    const ratios = path ? evenSplitRatios(path, count) : []
    for (const { nodePath, ratio } of ratios) {
      store.setTabGroupSplitRatio(worktreeId, nodePath, ratio)
    }
    return ratios.length === count
  }
  if (count === 0 || tryNow()) {
    return
  }
  const stop = (): void => {
    clearTimeout(timer)
    unsubscribe()
  }
  const timer = setTimeout(stop, LAYOUT_WAIT_MS)
  let previousLayouts = useAppStore.getState().layoutByWorktree
  const unsubscribe = subscribeAppStoreKeys(['layoutByWorktree'], () => {
    const layouts = useAppStore.getState().layoutByWorktree
    if (layouts === previousLayouts) {
      return
    }
    previousLayouts = layouts
    if (tryNow()) {
      stop()
    }
  })
}

export function reloadScreenSizes(view: ScreenSizesView): void {
  void screenSizesApi()?.reload(viewPageIds(view))
}

/** Closes the size tabs; the page the view came from stays. */
export function closeScreenSizes(view: ScreenSizesView): void {
  void screenSizesApi()?.unlink(viewPageIds(view))
  removeScreenSizesView(view)
  const store = useAppStore.getState()
  for (const size of view.sizes) {
    store.closeBrowserTab(size.browserTabId)
  }
}
