// Forca fork: the site theme a live page shows (fleet/plans/site-themes.md). Its CSS goes in from the
// page preload at document start (site-theme-sync.ts); on Hacker News, `bindSiteTheme` also runs the
// page script with the reading tools after each load (fleet/plans/hacker-news.md).
import { useEffect } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { openUrlInSplit } from '../../browser/new-tab/new-tab-open'
import { HN_TOOL_DEFAULTS, type HnOptions } from './hn/hn-guest-types'
import { hackerNewsScript, readHnMessage } from './hn/hn-script'
import { hnWords } from './hn/hn-words'
import { bindSiteTheme } from './site-theme-binding'
import { ensureSiteThemeSync } from './site-theme-sync'
import { useSiteTheme } from './site-theme-state'

/** "Article beside" from the Hacker News page: the story opens in a split next to the thread. */
function onHackerNewsMessage(pageId: string, line: string): void {
  const message = readHnMessage(line)
  if (message?.type !== 'beside') {
    return
  }
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      openUrlInSplit(page.worktreeId, message.url)
      return
    }
  }
}

/** Applies the page's site theme while the page lives. */
export function useSiteThemePage(pageId: string, url: string): void {
  const t = useTranslate()
  const theme = useSiteTheme(url)
  const options: HnOptions | null =
    theme?.recipe.id === 'hackernews'
      ? {
          off: false,
          fold: theme.look.fold,
          markPoster: theme.look.markPoster,
          tools: { ...HN_TOOL_DEFAULTS, ...theme.look.extras },
          words: hnWords(t)
        }
      : null
  const script = options ? hackerNewsScript(options) : ''
  const undo = options ? hackerNewsScript({ ...options, off: true }) : ''
  const onMessage = options ? onHackerNewsMessage : undefined

  useEffect(() => {
    ensureSiteThemeSync()
  }, [])

  useEffect(() => {
    if (!script) {
      return
    }
    return bindSiteTheme(pageId, { css: '', script, undo, onMessage })
  }, [pageId, script, undo, onMessage])
}
