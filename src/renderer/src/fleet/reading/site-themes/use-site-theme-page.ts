// Forca fork: the site theme a live page shows (fleet/plans/site-themes.md): its CSS and, on Hacker
// News, the page script for folded replies and the marked poster. `bindSiteTheme` puts them in.
import { useEffect } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { bindSiteTheme } from './site-theme-binding'
import { hackerNewsExtrasInGuest, type HackerNewsExtras } from './site-theme-guest'
import { useSiteTheme } from './site-theme-state'

function extrasScript(options: HackerNewsExtras): string {
  return `(function () { try { return (${hackerNewsExtrasInGuest.toString()})(document, ${JSON.stringify(options)}) } catch (error) { return 0 } })()`
}

/** Applies the page's site theme while the page lives. */
export function useSiteThemePage(pageId: string, url: string): void {
  const t = useTranslate()
  const theme = useSiteTheme(url)
  const css = theme ? theme.recipe.css(theme.look) : ''
  const extras: HackerNewsExtras | null =
    theme?.recipe.id === 'hackernews'
      ? {
          fold: theme.look.fold,
          markPoster: theme.look.markPoster,
          more: t('fleet.siteTheme.moreReplies', '{{count}} more replies'),
          less: t('fleet.siteTheme.hideReplies', 'Hide replies')
        }
      : null
  const script = extras ? extrasScript(extras) : ''
  const undo = extras ? extrasScript({ ...extras, fold: 0, markPoster: false }) : ''

  useEffect(() => {
    if (!css && !script) {
      return
    }
    return bindSiteTheme(pageId, { css, script, undo })
  }, [pageId, css, script, undo])
}
