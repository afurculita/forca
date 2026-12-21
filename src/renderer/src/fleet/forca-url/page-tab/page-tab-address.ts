// Forca fork (FOR-429, FOR-430): a Forca page tab writes its own address as the person moves inside
// the page (a Settings section, an open task, a Memory project), without loading anything.
import { useAppStore } from '@/store'
import type { BrowserPage } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { forcaTabPageOf } from './forca-page-tab'

export function findBrowserPage(pageId: string): BrowserPage | null {
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((entry) => entry.id === pageId)
    if (page) {
      return page
    }
  }
  return null
}

/** Addresses a page tab wrote itself, so they are not applied back as a place to go. */
const writtenAddress = new Map<string, string>()

export function wrotePageTabAddress(pageId: string, url: string): boolean {
  return writtenAddress.get(pageId) === url
}

/** Puts an address on a Forca page tab without loading anything. */
export function setPageTabAddress(pageId: string, url: string): void {
  const state = useAppStore.getState()
  state.setBrowserPageUrl(pageId, url)
  // Why: a URL change marks the page loading, and nothing loads under a Forca page to clear it.
  state.updateBrowserPageState(pageId, { loading: false })
}

/** The page inside the tab moved: its address follows. */
export function showPageTabAddress(pageId: string, url: string): void {
  const page = findBrowserPage(pageId)
  if (!page || page.url === url || !forcaTabPageOf(page.url)) {
    return
  }
  writtenAddress.set(pageId, url)
  setPageTabAddress(pageId, url)
}

/**
 * Closes the tab that shows this page. A close asked from outside the tab (Escape typed in the
 * terminal next to it) is ignored: the page's Escape handlers listen on the whole window.
 */
function isShown(element: Element): boolean {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
}

export function closePageTab(pageId: string): void {
  const root = document.querySelector(`[data-forca-page-tab-id="${CSS.escape(pageId)}"]`)
  const focused = document.activeElement
  if (root && focused && focused !== document.body && !root.contains(focused)) {
    return
  }
  // Why: a page tab out of sight (another tab in front) keeps its page mounted, and its Escape
  // handler still hears Escape when nothing has the focus; only the tab on screen closes (FOR-433).
  if (root && !isShown(root)) {
    return
  }
  const page = findBrowserPage(pageId)
  writtenAddress.delete(pageId)
  if (page) {
    useAppStore.getState().closeBrowserTab(page.workspaceId)
  }
}
