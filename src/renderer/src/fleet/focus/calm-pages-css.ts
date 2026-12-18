// Forca fork: calm pages' hide rules in every open page of a calm site (fleet/plans/focus-tools.md,
// step 3). The CSS goes in with the site theme binding, so it comes back after each load and leaves
// when calm is turned off or the page goes to another site. YouTube's comes from its video Focus.
// Which sites are calm comes from `calmSwitchesNow` (own switches plus the running mood's list).
import { useAppStore } from '@/store'
import { calmHideCss, calmSiteOfUrl } from '../../../../shared/fleet/focus/calm-rules'
import { bindSiteTheme } from '../reading/site-themes/site-theme-binding'
import { calmSwitchesNow, useCalm } from './calm-store'
import { useFocus } from './focus-store'

type Bound = { css: string; release: () => void }

/** The hide CSS each open page should have now: page id -> CSS. */
export function calmCssByPage(
  pages: readonly { id: string; url: string }[],
  sites: Partial<Record<string, boolean>>
): Map<string, string> {
  const out = new Map<string, string>()
  for (const page of pages) {
    const site = calmSiteOfUrl(page.url)
    const css = site && sites[site.id] === true ? calmHideCss(site) : ''
    if (css) {
      out.set(page.id, css)
    }
  }
  return out
}

/** Starts keeping the CSS in step; the returned function takes it all out again. */
export function startCalmPagesCss(): () => void {
  const bound = new Map<string, Bound>()
  const sync = (): void => {
    const pages = Object.values(useAppStore.getState().browserPagesByWorkspace).flat()
    const wanted = calmCssByPage(pages, calmSwitchesNow())
    for (const [pageId, entry] of bound) {
      if (wanted.get(pageId) !== entry.css) {
        entry.release()
        bound.delete(pageId)
      }
    }
    for (const [pageId, css] of wanted) {
      if (!bound.has(pageId)) {
        bound.set(pageId, { css, release: bindSiteTheme(pageId, { css, script: '', undo: '' }) })
      }
    }
  }
  sync()
  const stopPages = useAppStore.subscribeKeys(['browserPagesByWorkspace'], sync)
  const stopCalm = useCalm.subscribe((state, before) => {
    if (state.sites !== before.sites || state.moods !== before.moods) {
      sync()
    }
  })
  const stopSession = useFocus.subscribe((state, before) => {
    if (state.session?.mood !== before.session?.mood) {
      sync()
    }
  })
  return () => {
    stopPages()
    stopCalm()
    stopSession()
    for (const entry of bound.values()) {
      entry.release()
    }
    bound.clear()
  }
}
