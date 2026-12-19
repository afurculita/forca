// Forca fork: Gmail's unread mail in Forca's sidebar (fleet/plans/essential-sites.md, step 6,
// FOR-400): the count on the Gmail tab's row, and a dot on the space that holds it. The page sends
// the count (gmail-parts/gmail-unread.ts); its "Aa" switch turns both off.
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

const NONE: ReadonlySet<string> = new Set()

/** The spaces with a Gmail page that has unread mail. */
export function useMailSpaces(): ReadonlySet<string> {
  const unread = useSocialPages((state) => state.unread)
  // Page id and its workspace, one per line: changes only as pages open, close or move.
  const pages = useAppStoreFields(['browserPagesByWorkspace'], (s) =>
    Object.values(s.browserPagesByWorkspace)
      .flatMap((list) => list.map((page) => `${page.id}\t${page.worktreeId}`))
      .join('\n')
  )
  const catalog = useSpaceCatalog()
  return useMemo(() => {
    const spaces = new Set<string>()
    for (const row of pages ? pages.split('\n') : []) {
      const [pageId, worktreeId] = row.split('\t')
      const space = (unread[pageId] ?? 0) > 0 ? catalog.spaceOf.get(worktreeId) : undefined
      if (space) {
        spaces.add(space)
      }
    }
    return spaces.size > 0 ? spaces : NONE
  }, [pages, unread, catalog])
}
