// Forca fork: how far a docked tab chat starts below a web page's address bar.
import { useLayoutEffect, useState } from 'react'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { tabChatKind } from './tab-context-read'

/** Marks a browser page's address bar with its workspace id (seam in browser-page-chrome-header). */
export const BROWSER_CHROME_ATTR = 'data-forca-browser-chrome'

/** The address bar's workspace id for a page tab; other tabs have no bar to clear. */
export function chromeWorkspaceFor(
  tab: Pick<Tab, 'contentType' | 'viewMode' | 'entityId'> | null | undefined
): string | null {
  return tab && tabChatKind(tab) === 'page' ? tab.entityId : null
}

function measure(workspaceId: string, groupId: string): number {
  const bar = document.querySelector<HTMLElement>(
    `[${BROWSER_CHROME_ATTR}="${CSS.escape(workspaceId)}"]`
  )
  const body = document.querySelector<HTMLElement>(
    `[data-tab-group-body-id="${CSS.escape(groupId)}"]`
  )
  if (!bar || !body) {
    return 0
  }
  return Math.max(
    0,
    Math.round(bar.getBoundingClientRect().bottom - body.getBoundingClientRect().top)
  )
}

/**
 * The address bar's bottom edge, in px below the top of the pane's body. The bar lives in the
 * retained browser overlay, out of reach of a CSS anchor, so it is measured and kept in step with
 * its size (a find bar or notice makes it taller).
 */
export function useBrowserChromeInset(
  workspaceId: string | null,
  groupId: string,
  active: boolean
): number {
  const [inset, setInset] = useState(0)
  useLayoutEffect(() => {
    if (!workspaceId || !active) {
      setInset(0)
      return
    }
    const update = (): void => setInset(measure(workspaceId, groupId))
    update()
    const bar = document.querySelector(`[${BROWSER_CHROME_ATTR}="${CSS.escape(workspaceId)}"]`)
    const observer = new ResizeObserver(update)
    if (bar) {
      observer.observe(bar)
    }
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [workspaceId, groupId, active])
  return inset
}
