// Forca fork: works out which sites are blocked right now, tells main (which stops their pages
// loading), and reloads open pages whose block began or ended (fleet/plans/focus-tools.md, step 2).
// No polling: it runs when the session or the rules change, and at the next moment a block ends.
import { create } from 'zustand'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { useAppStore } from '@/store'
import { focusEndsAt } from '../../../../shared/fleet/focus/focus-session'
import {
  activeFocusBlocks,
  focusDayKey,
  focusSiteMatches,
  nextLocalMidnight,
  type FocusBlock
} from '../../../../shared/fleet/focus/focus-sites'
import { useFocus } from './focus-store'
import { useFocusSites } from './focus-sites-store'

export const useFocusBlocks = create<{ blocks: FocusBlock[] }>(() => ({ blocks: [] }))

export function computeFocusBlocks(now: number): FocusBlock[] {
  const sites = useFocusSites.getState()
  return activeFocusBlocks({
    rules: Object.values(sites.rules),
    session: useFocus.getState().session,
    usedToday: sites.usage[focusDayKey(now)] ?? {},
    allows: sites.allows,
    now
  })
}

/** The next moment a block can end or begin on its own. */
function nextChangeAt(now: number): number {
  const times = [nextLocalMidnight(now)]
  const { session } = useFocus.getState()
  if (session && focusEndsAt(session) > now) {
    times.push(focusEndsAt(session))
  }
  for (const until of Object.values(useFocusSites.getState().allows)) {
    if (until > now) {
      times.push(until)
    }
  }
  return Math.min(...times)
}

function committedUrl(webview: Electron.WebviewTag): string {
  try {
    return webview.getURL()
  } catch {
    return ''
  }
}

/** Loaded pages of newly blocked sites load again (main stops them); stopped pages of freed sites load. */
function reloadChangedPages(added: readonly string[], removed: readonly string[]): void {
  for (const page of Object.values(useAppStore.getState().browserPagesByWorkspace).flat()) {
    const webview = webviewRegistry.get(page.id)
    if (!webview) {
      // Not made yet: it loads the page's address when it is.
      continue
    }
    // A stopped page keeps its address in the tab while the webview shows nothing (or what came before).
    const target = page.loadError?.validatedUrl || page.url
    const shown = committedUrl(webview)
    if (removed.some((site) => focusSiteMatches(site, target)) && shown !== target) {
      void webview.loadURL(target).catch(() => {})
    } else if (added.some((site) => focusSiteMatches(site, shown))) {
      webview.reload()
    }
  }
}

let sentSites: string[] = []
let timer: ReturnType<typeof setTimeout> | null = null

function refresh(): void {
  const now = Date.now()
  const blocks = computeFocusBlocks(now)
  useFocusBlocks.setState({ blocks })
  const sites = [...new Set(blocks.map((block) => block.rule.site))].sort()
  if (sites.join('\n') !== sentSites.join('\n')) {
    const added = sites.filter((site) => !sentSites.includes(site))
    const removed = sentSites.filter((site) => !sites.includes(site))
    sentSites = sites
    const api = window.api.fleet?.focus
    void api
      ?.setBlockedSites(sites)
      .then(() => reloadChangedPages(added, removed))
      .catch(() => {})
  }
  if (timer !== null) {
    clearTimeout(timer)
  }
  timer = setTimeout(refresh, Math.max(1000, nextChangeAt(now) - now + 250))
}

/** Starts the sync for this window; the returned function stops it. */
export function startFocusBlocksSync(): () => void {
  const stopSession = useFocus.subscribe((state, before) => {
    if (state.session !== before.session) {
      refresh()
    }
  })
  const stopSites = useFocusSites.subscribe((state, before) => {
    if (
      state.rules !== before.rules ||
      state.allows !== before.allows ||
      state.usage !== before.usage
    ) {
      refresh()
    }
  })
  refresh()
  return () => {
    stopSession()
    stopSites()
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }
}
