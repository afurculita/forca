// Forca fork (FOR-430): what a Forca page needs to know when it is shown in a tab. Outside a tab
// the hooks do nothing and the page works full window as before.
import { createContext, useCallback, useContext, useEffect } from 'react'
import { closePageTab, showPageTabAddress } from './page-tab-address'

/** The browser page id of the tab a Forca page is shown in; null full window. */
export const ForcaPageTabContext = createContext<string | null>(null)

/** In a tab, the page's close button and Escape close the tab instead of the full-window page. */
export function useClosePageHere(closePage: () => void): () => void {
  const pageId = useContext(ForcaPageTabContext)
  return useCallback(() => {
    if (pageId) {
      closePageTab(pageId)
    } else {
      closePage()
    }
  }, [closePage, pageId])
}

/** In a tab, the tab's address follows the place shown; null leaves the address as it is. */
export function usePageTabAddress(url: string | null): void {
  const pageId = useContext(ForcaPageTabContext)
  useEffect(() => {
    if (pageId && url) {
      showPageTabAddress(pageId, url)
    }
  }, [pageId, url])
}
