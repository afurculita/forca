import React, { useEffect } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import type { useTranslate } from '@/i18n/use-translate'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { badgeText } from '../spaces/space-activity'
import { useLinkRouting, type QuietLink } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 6): links that landed quietly in a space, as a
 * count on its dock square, like unread mail. Showing the workspace marks its links seen; a click
 * on the square opens the newest one.
 */

type Translate = ReturnType<typeof useTranslate>

function stillOpen(tabs: AppState['browserTabsByWorktree'], link: QuietLink): boolean {
  return (tabs[link.worktreeId] ?? []).some((tab) => tab.id === link.tabId)
}

/** How many quiet links wait in a space, counting only tabs that are still open. */
export function useQuietLinkCount(spaceId: string): number {
  const quiet = useLinkRouting((state) => state.quiet)
  return useAppStoreKey(
    'browserTabsByWorktree',
    (tabs) => quiet.filter((link) => link.spaceId === spaceId && stillOpen(tabs, link)).length
  )
}

/** The workspace on screen has been seen: its quiet links stop counting. */
export function useSeeQuietLinks(): void {
  const active = useAppStoreKey('activeWorktreeId')
  useEffect(() => {
    if (active) {
      useLinkRouting.getState().seeQuiet(active)
    }
  }, [active])
}

/** Opens the newest quiet link in a space. False when there is none, so the click goes on. */
export function goToQuietLink(spaceId: string): boolean {
  const tabs = useAppStore.getState().browserTabsByWorktree
  const newest = useLinkRouting
    .getState()
    .quiet.filter((link) => link.spaceId === spaceId && stillOpen(tabs, link))
    .sort((a, b) => b.at - a.at)[0]
  if (!newest) {
    return false
  }
  useLinkRouting.getState().seeQuiet(newest.worktreeId)
  goToWorkspaceTab(newest.worktreeId, newest.tabId)
  return true
}

/** The words for the dock square's label, e.g. "2 new links". */
export function quietLinkLabel(t: Translate, count: number): string | null {
  return count > 0
    ? t('fleet.linkRouting.quietCount', '{{count}} new links', {
        count,
        defaultValue_one: '{{count}} new link'
      })
    : null
}

/** Top left of a dock square, the corner the activity badges leave free. */
export function QuietLinkDot({ count }: { count: number }): React.JSX.Element | null {
  const text = badgeText(count)
  return text ? (
    <span
      aria-hidden
      data-forca-space-links={count}
      className="pointer-events-none absolute -top-1.5 -left-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-foreground px-[3px] text-[9px] leading-none font-semibold text-background tabular-nums ring-2 ring-worktree-sidebar"
    >
      {text}
    </span>
  ) : null
}
