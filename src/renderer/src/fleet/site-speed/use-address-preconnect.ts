// Forca fork: while the person types in a page's address bar, open the connections for the
// address Enter would go to (fleet/plans/essential-sites.md, step 2, LOCAL-396).
import { useEffect } from 'react'
import { registeredWebContentsIds } from '@/components/browser-pane/host-guest/webview-registry'

/** A short pause in typing first, so every keystroke does not open a new site. */
const TYPING_PAUSE_MS = 120

export function useAddressPreconnect(pageId: string, url: string): void {
  useEffect(() => {
    if (!/^https?:\/\//i.test(url)) {
      return
    }
    const timer = setTimeout(() => {
      // Looked up here, not while rendering: React Compiler keeps the first answer of a render read.
      // The page's own guest gives the tab's sign-in profile; none yet means the default profile.
      const guestId = registeredWebContentsIds.get(pageId) ?? null
      window.api.fleet?.siteSpeed?.preconnect(guestId, url)
    }, TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [pageId, url])
}
