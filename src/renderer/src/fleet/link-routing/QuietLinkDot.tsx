import React, { useEffect, useMemo } from 'react'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { useTranslate } from '@/i18n/use-translate'
import { goToWorkspaceTab } from '../browser/new-tab/new-tab-open'
import { badgeText } from '../spaces/space-activity'
import { switchToSpace } from '../spaces/space-actions'
import { useLinkRouting, type QuietLink } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 6): links that landed quietly in a space, as a
 * count on its dock square and its card in the All sheet, like unread mail. The All button adds
 * up the spaces the dock does not show. Looking at a page marks its link seen; a click
 * on the square opens the newest one.
 */

type Translate = ReturnType<typeof useTranslate>

/** Each workspace's browser tabs; only their ids matter here. */
type OpenTabs = Readonly<Record<string, readonly { id: string }[] | undefined>>

function stillOpen(tabs: OpenTabs, link: QuietLink): boolean {
  return (tabs[link.worktreeId] ?? []).some((tab) => tab.id === link.tabId)
}

/** The tab ids of quiet links whose tabs are still open. */
export function openQuietTabIds(quiet: readonly QuietLink[], tabs: OpenTabs): string[] {
  return quiet.filter((link) => stillOpen(tabs, link)).map((link) => link.tabId)
}

/** Quiet links per space, counting only tabs that are still open. */
export function quietLinkCounts(
  quiet: readonly QuietLink[],
  openTabIds: ReadonlySet<string>
): Map<string, number> {
  const counts = new Map<string, number>()
  for (const link of quiet) {
    if (link.spaceId && openTabIds.has(link.tabId)) {
      counts.set(link.spaceId, (counts.get(link.spaceId) ?? 0) + 1)
    }
  }
  return counts
}

/** How many quiet links wait in each space. */
export function useQuietLinkCounts(): ReadonlyMap<string, number> {
  const quiet = useLinkRouting((state) => state.quiet)
  // A string, so tab changes that do not open or close a quiet tab leave the dock alone.
  const open = useAppStoreKey('browserTabsByWorktree', (tabs) =>
    openQuietTabIds(quiet, tabs).join('\n')
  )
  return useMemo(() => quietLinkCounts(quiet, new Set(open.split('\n'))), [quiet, open])
}

/** Quiet links in the spaces the dock does not show, for the All button. */
export function quietOutside(
  counts: ReadonlyMap<string, number>,
  shownInDock: readonly string[]
): number {
  const shown = new Set(shownInDock)
  let total = 0
  for (const [spaceId, count] of counts) {
    if (!shown.has(spaceId)) {
      total += count
    }
  }
  return total
}

/**
 * A quiet link stops counting once you look at its page, not when you open its workspace: a
 * workspace can hold several new links (link-routing-next.md, step 2).
 */
export function useSeeQuietLinks(): void {
  const kind = useAppStoreKey('activeTabType')
  const page = useAppStoreKey('activeBrowserTabId')
  useEffect(() => {
    if (kind === 'browser' && page) {
      useLinkRouting.getState().dropQuiet(page)
    }
  }, [kind, page])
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
  useLinkRouting.getState().dropQuiet(newest.tabId)
  goToWorkspaceTab(newest.worktreeId, newest.tabId)
  return true
}

/** A space's dock square or All-sheet card: the newest quiet link if there is one, else the space. */
export function openSpaceAtLinks(spaceId: string): void {
  if (!goToQuietLink(spaceId)) {
    switchToSpace(spaceId)
  }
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

/**
 * Top left of a space's icon, the corner the activity badges leave free. `className` sets the
 * ring to the colour of the surface under the icon.
 */
export function QuietLinkDot({
  count,
  className
}: {
  count: number
  className?: string
}): React.JSX.Element | null {
  const text = badgeText(count)
  return text ? (
    <span
      aria-hidden
      data-forca-space-links={count}
      className={cn(
        'pointer-events-none absolute -top-1.5 -left-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-foreground px-[3px] text-[9px] leading-none font-semibold text-background tabular-nums ring-2 ring-worktree-sidebar',
        className
      )}
    >
      {text}
    </span>
  ) : null
}
