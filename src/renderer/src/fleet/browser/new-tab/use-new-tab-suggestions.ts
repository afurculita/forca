import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useNow } from '@/lib/window-activity/use-now'
import {
  historyHost,
  prepareBrowserHistoryEntries,
  rankBrowserTopSites
} from '@/lib/browser/history/browser-history-match'
import type { BrowserHistoryEntry } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { isPinned } from './pins-model'
import { useFleetPins } from './pins-store'
import { useFleetVisitLog } from './visit-log-store'
import { rankProjectSuggestions } from './visit-log-model'

export type NewTabSuggestions = {
  history: BrowserHistoryEntry[]
  suggested: BrowserHistoryEntry[]
  rankedForProject: boolean
  faviconFor: (url: string) => string | null
}

/** Suggested tiles (this project's visits first, then global history) without pinned sites. */
export function useNewTabSuggestions(scope: string | null, tiles: number): NewTabSuggestions {
  const history = useAppStoreKey('browserUrlHistory')
  const allPins = useFleetPins((s) => s.pins)
  const visits = useFleetVisitLog((s) => (scope ? s.log[scope] : undefined))
  // Recency weights only need to move every few minutes.
  const now = useNow(5 * 60_000)
  const ranked = useMemo(() => {
    const globalRanking = rankBrowserTopSites({
      prepared: prepareBrowserHistoryEntries(history),
      limit: Number.POSITIVE_INFINITY,
      now
    })
    return rankProjectSuggestions({
      visits,
      globalRanking,
      limit: tiles,
      now,
      exclude: (entry) => isPinned(allPins, scope, entry.url)
    })
  }, [history, visits, allPins, scope, tiles, now])
  const faviconFor = useMemo(() => {
    const byHost = new Map<string, string>()
    for (const entry of history) {
      const host = historyHost(entry.url)
      if (entry.faviconUrl && !byHost.has(host)) {
        byHost.set(host, entry.faviconUrl)
      }
    }
    return (url: string): string | null => byHost.get(historyHost(url)) ?? null
  }, [history])
  return {
    history,
    suggested: ranked.entries,
    rankedForProject: ranked.rankedForProject,
    faviconFor
  }
}
