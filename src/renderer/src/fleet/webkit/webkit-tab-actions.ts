// Forca fork: moving a tab into WebKit and back (fleet/plans/essential-sites.md, step 9).
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { mayMoveToWebkit, webkitRuleSite } from '../../../../shared/fleet/webkit/webkit-tabs'
import {
  isWebkitPage,
  markSiteNoticed,
  rememberMovedSite,
  setWebkitTab,
  useWebkitTabs,
  webkitRules
} from './webkit-tab-store'

/** Tabs sent back to Chromium this session; they stay there until reopened. */
const chromiumTabs = new Set<string>()
/** Tabs moved by a DRM refusal; a tab moves at most once. */
const movedTabs = new Set<string>()
let available: Promise<boolean> | null = null
let listening = false

export function webkitAvailable(): Promise<boolean> {
  available ??= window.api.fleet?.webkit?.available().catch(() => false) ?? Promise.resolve(false)
  return available
}

export function stayedInChromium(pageId: string): boolean {
  return chromiumTabs.has(pageId)
}

function siteLabel(site: string): string {
  const name = site.replace(/^(open|music|play)\./, '').split('.')[0] ?? site
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function park(pageId: string): void {
  const webview = webviewRegistry.get(pageId)
  try {
    webview?.stop()
    void webview?.loadURL('about:blank').catch(() => {})
  } catch {
    // Not attached yet: main parks it when it starts loading.
  }
}

export function enterWebkit(pageId: string, url: string): void {
  setWebkitTab(pageId, { reportedUrl: url, state: null })
  park(pageId)
  const site = webkitRuleSite(url)
  if (site && !webkitRules().noticed?.includes(site)) {
    markSiteNoticed(site)
    toast(
      translate(
        'fleet.webkit.moved',
        "{{site}} plays in Safari's engine here. Sign in once more.",
        {
          site: siteLabel(site)
        }
      ),
      {
        duration: 8000,
        action: {
          label: translate('fleet.webkit.openInChromium', 'Open in Chromium'),
          onClick: () => openInChromium(pageId)
        }
      }
    )
  }
}

/** Moves the tab back to its Chromium guest at the address WebKit was on. */
export function openInChromium(pageId: string): void {
  const tab = useWebkitTabs.getState().tabs[pageId]
  if (!tab) {
    return
  }
  chromiumTabs.add(pageId)
  const url = tab.state?.url || tab.reportedUrl
  void (window.api.fleet?.webkit?.close(pageId) ?? Promise.resolve()).finally(() => {
    setWebkitTab(pageId, null)
    try {
      void webviewRegistry
        .get(pageId)
        ?.loadURL(url)
        .catch(() => {})
    } catch {
      // The guest reloads the store address when it attaches.
    }
  })
}

/** The tab left the WebKit site for an address Chromium handles. */
export function leaveWebkit(pageId: string, url: string): void {
  void (window.api.fleet?.webkit?.close(pageId) ?? Promise.resolve()).finally(() => {
    setWebkitTab(pageId, null)
    try {
      void webviewRegistry
        .get(pageId)
        ?.loadURL(url)
        .catch(() => {})
    } catch {
      // The guest loads the store address when it attaches.
    }
  })
}

/** One listener per window: WebKit state into the store, DRM refusals into site rules. */
export function listenToWebkit(): void {
  const api = window.api.fleet?.webkit
  if (listening || !api) {
    return
  }
  listening = true
  api.onState((pageId, state) => {
    const tab = useWebkitTabs.getState().tabs[pageId]
    if (!tab) {
      return
    }
    const url = state.url || tab.reportedUrl
    setWebkitTab(pageId, { reportedUrl: url, state })
    const store = useAppStore.getState()
    const page = Object.values(store.browserPagesByWorkspace)
      .flat()
      .find((item) => item.id === pageId)
    if (page && url && page.url !== url) {
      store.setBrowserPageUrl(pageId, url)
    }
    store.updateBrowserPageState(pageId, {
      ...(state.title ? { title: state.title } : {}),
      loading: state.loading,
      canGoBack: state.canGoBack,
      canGoForward: state.canGoForward,
      loadError: null
    })
  })
  api.onDrmRefused((pageId, url) => {
    if (isWebkitPage(pageId) || movedTabs.has(pageId) || chromiumTabs.has(pageId)) {
      return
    }
    const site = webkitRuleSite(url)
    if (!site || !mayMoveToWebkit(url, webkitRules())) {
      return
    }
    movedTabs.add(pageId)
    // The rule change moves the tab (WebkitTabController).
    rememberMovedSite(site)
  })
}
