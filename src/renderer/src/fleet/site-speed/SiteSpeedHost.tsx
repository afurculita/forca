// Forca fork: once after launch, open connections to the person's most-used sites, so the first
// visit of the day skips the connection setup (fleet/plans/essential-sites.md, step 2, LOCAL-396).
// It draws nothing.
import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  prepareBrowserHistoryEntries,
  rankBrowserTopSites
} from '@/lib/browser/history/browser-history-match'
import { WARM_SITES_COUNT } from '../../../../shared/fleet/site-speed/site-speed'

/** Wait for the window and its first pages to settle before using the network for this. */
const AFTER_LAUNCH_MS = 4000

export function ForcaSiteSpeedHost(): null {
  const hasHistory = useAppStoreKey('browserUrlHistory').length > 0
  const warmed = useRef(false)

  useEffect(() => {
    if (!hasHistory || warmed.current) {
      return
    }
    const timer = setTimeout(() => {
      warmed.current = true
      const top = rankBrowserTopSites({
        limit: WARM_SITES_COUNT,
        prepared: prepareBrowserHistoryEntries(useAppStore.getState().browserUrlHistory)
      })
      window.api.fleet?.siteSpeed?.warmSites(top.map((entry) => entry.url))
    }, AFTER_LAUNCH_MS)
    return () => clearTimeout(timer)
  }, [hasHistory])
  return null
}
