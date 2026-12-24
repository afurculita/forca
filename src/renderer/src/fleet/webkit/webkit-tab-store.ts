// Forca fork: which tabs play in WebKit right now, and the saved site rules
// (fleet/plans/essential-sites.md, step 9). Upstream browser code asks isWebkitPage() to keep its
// Chromium guest out of the way while a tab is in WebKit.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import { appStoreActions } from '@/store/actions'
import type {
  WebkitGo,
  WebkitSiteRules,
  WebkitViewState
} from '../../../../shared/fleet/webkit/webkit-tabs'

export type WebkitTab = {
  /** The last address the WebKit view reported; a store URL equal to it came from WebKit. */
  reportedUrl: string
  state: WebkitViewState | null
}

export const useWebkitTabs = create<{ tabs: Record<string, WebkitTab> }>(() => ({ tabs: {} }))

export function isWebkitPage(pageId: string): boolean {
  return pageId in useWebkitTabs.getState().tabs
}

export function setWebkitTab(pageId: string, tab: WebkitTab | null): void {
  useWebkitTabs.setState(({ tabs }) => {
    const next = { ...tabs }
    if (tab) {
      next[pageId] = tab
    } else {
      delete next[pageId]
    }
    return { tabs: next }
  })
}

/** Sends back, forward, reload or stop to a WebKit tab; false when the tab is in Chromium. */
export function webkitGo(pageId: string, action: WebkitGo): boolean {
  if (!isWebkitPage(pageId)) {
    return false
  }
  window.api.fleet?.webkit?.go(pageId, action)
  return true
}

export function webkitRules(): WebkitSiteRules {
  return useAppStore.getState().settings?.webkitSites ?? {}
}

function withSite(list: string[] | undefined, site: string): string[] {
  return list?.includes(site) ? list : [...(list ?? []), site]
}

function withoutSite(list: string[] | undefined, site: string): string[] {
  return (list ?? []).filter((item) => item !== site)
}

function saveRules(rules: WebkitSiteRules): void {
  void appStoreActions.updateSettings({ webkitSites: rules })
}

export function rememberMovedSite(site: string): void {
  const rules = webkitRules()
  saveRules({
    ...rules,
    moved: withSite(rules.moved, site),
    chromium: withoutSite(rules.chromium, site)
  })
}

export function markSiteNoticed(site: string): void {
  const rules = webkitRules()
  saveRules({ ...rules, noticed: withSite(rules.noticed, site) })
}

/** "Always open in Chromium": the site stays out of WebKit until removed in Settings. */
export function sendSiteToChromium(site: string): void {
  const rules = webkitRules()
  saveRules({
    ...rules,
    moved: withoutSite(rules.moved, site),
    chromium: withSite(rules.chromium, site)
  })
}

/** Settings' remove button: the site goes back to the default for it. */
export function forgetWebkitSite(site: string): void {
  const rules = webkitRules()
  saveRules({
    ...rules,
    moved: withoutSite(rules.moved, site),
    chromium: withoutSite(rules.chromium, site)
  })
}
