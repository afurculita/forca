// Forca fork: Gmail's unread mail in Forca's sidebar (fleet/plans/essential-sites.md, step 6,
// FOR-400): the count on the Gmail tab's row, and a dot on the space that holds it. The page sends
// the count (gmail-parts/gmail-unread.ts); its "Aa" switch turns both off. GitHub's pull request
// checks show the same way (step 7, FOR-401): ✓, ✗ or a running dot on the row, and the dot on the
// space when a check failed (github-parts/github-checks.ts).
import type React from 'react'
import { useMemo } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { useSpaceCatalog } from '../../../spaces/space-data'
import { useSocialPages } from './social-page'

/** Unread mails across a browser tab's pages (its entity id). */
function useTabUnread(browserTabId: string): number {
  const pageIds = useAppStoreFields(['browserPagesByWorkspace'], (s) =>
    (s.browserPagesByWorkspace[browserTabId] ?? []).map((page) => page.id).join('\n')
  )
  return useSocialPages((state) =>
    pageIds ? pageIds.split('\n').reduce((sum, id) => sum + (state.unread[id] ?? 0), 0) : 0
  )
}

/** The count on a Gmail tab's sidebar row; nothing with no unread mail. */
export function TabUnreadCount({
  browserTabId
}: {
  browserTabId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const count = useTabUnread(browserTabId)
  if (count <= 0) {
    return null
  }
  const label = t('fleet.siteTheme.social.unreadLabel', '{{count}} unread', { count })
  return (
    <span
      data-forca-tab-unread={count}
      title={label}
      aria-label={label}
      className="mx-0.5 rounded-full bg-[#d93025] px-1.5 text-[10px] leading-4 font-semibold text-white tabular-nums"
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

/** The worst checks state across a browser tab's pages: failed, then running, then passed. */
function useTabChecks(browserTabId: string): 'ok' | 'bad' | 'run' | null {
  const pageIds = useAppStoreFields(['browserPagesByWorkspace'], (s) =>
    (s.browserPagesByWorkspace[browserTabId] ?? []).map((page) => page.id).join('\n')
  )
  return useSocialPages((state) => {
    const states = pageIds ? pageIds.split('\n').map((id) => state.checks[id]) : []
    return states.includes('bad')
      ? 'bad'
      : states.includes('run')
        ? 'run'
        : states.includes('ok')
          ? 'ok'
          : null
  })
}

/** ✓, ✗ or a running dot on a pull request's sidebar row; nothing off a pull request. */
export function TabChecksMark({
  browserTabId
}: {
  browserTabId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const state = useTabChecks(browserTabId)
  if (!state) {
    return null
  }
  const label =
    state === 'bad'
      ? t('fleet.siteTheme.social.checksBad', 'A check failed')
      : state === 'run'
        ? t('fleet.siteTheme.social.checksRun', 'Checks running')
        : t('fleet.siteTheme.social.checksOk', 'Checks passed')
  return (
    <span
      data-forca-tab-checks={state}
      title={label}
      aria-label={label}
      className={
        state === 'bad'
          ? 'mx-0.5 text-[11px] leading-4 font-bold text-[#d1242f]'
          : state === 'run'
            ? 'mx-0.5 text-[9px] leading-4 text-[#bf8700]'
            : 'mx-0.5 text-[11px] leading-4 font-bold text-[#1a7f37]'
      }
    >
      {state === 'bad' ? '✗' : state === 'run' ? '●' : '✓'}
    </span>
  )
}

const NONE: ReadonlySet<string> = new Set()

/** The spaces with a pull request page whose checks failed. */
export function useFailingSpaces(): ReadonlySet<string> {
  const ids = useSocialPages((state) =>
    Object.keys(state.checks)
      .filter((id) => state.checks[id] === 'bad')
      .join('\n')
  )
  return useSpacesOfPages(ids)
}

/** The spaces with a Gmail page that has unread mail. */
export function useMailSpaces(): ReadonlySet<string> {
  const ids = useSocialPages((state) =>
    Object.keys(state.unread)
      .filter((id) => (state.unread[id] ?? 0) > 0)
      .join('\n')
  )
  return useSpacesOfPages(ids)
}

/** The spaces holding one of these pages (ids one per line). */
function useSpacesOfPages(ids: string): ReadonlySet<string> {
  // Page id and its workspace, one per line: changes only as pages open, close or move.
  const pages = useAppStoreFields(['browserPagesByWorkspace'], (s) =>
    Object.values(s.browserPagesByWorkspace)
      .flatMap((list) => list.map((page) => `${page.id}\t${page.worktreeId}`))
      .join('\n')
  )
  const catalog = useSpaceCatalog()
  return useMemo(() => {
    const marked = new Set(ids ? ids.split('\n') : [])
    const spaces = new Set<string>()
    for (const row of pages ? pages.split('\n') : []) {
      const [pageId, worktreeId] = row.split('\t')
      const space = marked.has(pageId) ? catalog.spaceOf.get(worktreeId) : undefined
      if (space) {
        spaces.add(space)
      }
    }
    return spaces.size > 0 ? spaces : NONE
  }, [pages, ids, catalog])
}
