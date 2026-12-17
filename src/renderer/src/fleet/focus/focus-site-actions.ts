import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { useAppStore } from '@/store'
import { isBlankBrowserUrl } from '../../../../shared/browser/browser-blank-page'
import { focusBlockForUrl } from '../../../../shared/fleet/focus/focus-sites'
import { useFocusBlocks } from './focus-blocks-sync'

function committedUrl(pageId: string): string {
  try {
    return webviewRegistry.get(pageId)?.getURL() ?? ''
  } catch {
    return ''
  }
}

/** Loads an address in the page, like the address bar: the page record moves first, so a blocked
 * page's error goes with it. False when the page has no webview yet. */
export function navigatePage(pageId: string, url: string): boolean {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return false
  }
  const store = useAppStore.getState()
  store.setBrowserPageUrl(pageId, url)
  store.updateBrowserPageState(pageId, { loading: true, loadError: null })
  void webview.loadURL(url).catch(() => {})
  return true
}

/** "Back to work": the page the tab was on before, when it is open; else the tab closes. */
export function leaveBlockedPage(pageId: string): void {
  const store = useAppStore.getState()
  const current = committedUrl(pageId)
  const usable =
    /^https?:/.test(current) &&
    !isBlankBrowserUrl(current) &&
    !focusBlockForUrl(useFocusBlocks.getState().blocks, current)
  if (usable && navigatePage(pageId, current)) {
    return
  }
  // A tab opened straight onto a blocked site has nothing to go back to.
  const page = Object.values(store.browserPagesByWorkspace)
    .flat()
    .find((candidate) => candidate.id === pageId)
  if (!page) {
    return
  }
  const pages = store.browserPagesByWorkspace[page.workspaceId] ?? []
  if (pages.length > 1) {
    store.closeBrowserPage(pageId)
  } else {
    store.closeBrowserTab(page.workspaceId)
  }
}
