// Forca fork: the site theme a live page shows (fleet/plans/site-themes.md). Its CSS goes in from the
// page preload at document start (site-theme-sync.ts); on Hacker News, `bindSiteTheme` also runs the
// page script with the reading tools after each load (fleet/plans/hacker-news.md).
import { useEffect } from 'react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { openUrlInSplit } from '../../browser/new-tab/new-tab-open'
import { HN_TOOL_DEFAULTS, type HnOptions } from './hn/hn-guest-types'
import { hackerNewsScript, readHnMessage } from './hn/hn-script'
import { hnWords } from './hn/hn-words'
import { GOOGLE_TOOL_DEFAULTS, type GoogleOptions } from './google/google-guest-types'
import { hiddenSiteList, useGoogleHiddenSites } from './google/google-hidden-sites'
import { onGooglePageMessage } from './google/google-page'
import { onSocialPageMessage, useSocialPages } from './social/social-page'
import { socialScript } from './social/social-script'
import {
  EMPTY_X_DATA,
  isSocialSite,
  SOCIAL_TOOL_DEFAULTS,
  type SocialOptions
} from './social/social-types'
import { socialWords } from './social/social-words'
import { useXMuted, xMutedList } from './social/x-muted-store'
import { useXSeen } from './social/x-seen'
import { redditThreadOf, useReddit } from './social/reddit-store'
import { useFocusTimeOn } from './social/gmail-focus'
import { GMAIL_TRACKERS } from '../../../../../shared/fleet/gmail/gmail-trackers'
import { useGithubRepos } from './social/github-repos'
import { googleScript } from './google/google-script'
import { googleWords } from './google/google-words'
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
  const locale = useIntlLocale()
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
  // Google Search: keys, hidden sites and peek (fleet/plans/essential-sites.md, step 3).
  const hiddenSites = useGoogleHiddenSites((state) => state.sites)
  const google: GoogleOptions | null =
    theme?.recipe.id === 'google'
      ? {
          off: false,
          tools: { ...GOOGLE_TOOL_DEFAULTS, ...theme.look.extras },
          hidden: hiddenSiteList(hiddenSites),
          words: googleWords(t)
        }
      : null
  // Facebook, Instagram and X: folded ads and suggestions, counts, Following first, long X
  // threads (fleet/plans/essential-sites.md, step 4).
  const showFolded = useSocialPages((state) => state.showFolded[pageId] === true)
  // X's caught-up line: changes only when a visit to home begins, so the page keeps its marks.
  const xSeen = useXSeen((state) => state.seen)
  const xSeenVisit = useXSeen((state) => state.visit)
  const recipeId = theme?.recipe.id
  const xMuted = useXMuted((state) => state.words)
  // Reddit: old or new, and when this thread's last visit began (changes only as a visit begins).
  const redditOld = useReddit((state) => state.old)
  // Gmail: the inbox waits during a Focus session's focus time.
  const focusTime = useFocusTimeOn()
  // GitHub: which repos are on this computer, for "Open in Forca" (step 7, FOR-401).
  const githubRepos = useGithubRepos()
  const redditThread = recipeId === 'reddit' ? redditThreadOf(url) : null
  const redditSince = useReddit((state) =>
    redditThread ? (state.visits[redditThread]?.prev ?? null) : null
  )
  const social: SocialOptions | null =
    theme && recipeId && isSocialSite(recipeId)
      ? {
          off: false,
          site: recipeId,
          tools: { ...SOCIAL_TOOL_DEFAULTS, ...theme.look.extras },
          showFolded,
          words: socialWords(t),
          x:
            recipeId === 'x'
              ? {
                  ...EMPTY_X_DATA,
                  muted: xMutedList(xMuted),
                  seen: xSeen,
                  seenVisit: xSeenVisit,
                  locale
                }
              : EMPTY_X_DATA,
          ...(recipeId === 'reddit'
            ? { reddit: { old: redditOld, since: redditSince, locale } }
            : {}),
          ...(recipeId === 'gmail'
            ? { gmail: { focus: focusTime, trackers: GMAIL_TRACKERS } }
            : {}),
          ...(recipeId === 'github'
            ? { github: { repos: githubRepos ? githubRepos.split('\n') : [] } }
            : {})
        }
      : null
  const script = options
    ? hackerNewsScript(options)
    : google
      ? googleScript(google)
      : social
        ? socialScript(social)
        : ''
  const undo = options
    ? hackerNewsScript({ ...options, off: true })
    : google
      ? googleScript({ ...google, off: true })
      : social
        ? socialScript({ ...social, off: true })
        : ''
  const onMessage = options
    ? onHackerNewsMessage
    : google
      ? onGooglePageMessage
      : social
        ? onSocialPageMessage
        : undefined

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
