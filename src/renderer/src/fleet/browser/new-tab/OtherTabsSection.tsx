import { useMemo } from 'react'
import { ChevronRight, Clock } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import { BrowserNewTabRow } from '@/components/browser-pane/new-tab/browser-new-tab-row'
import { isBlankBrowserUrl } from '@/lib/browser/palette/browser-palette-search'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { FleetNewTabSection, FleetRowWithActions, FOCUS_RING } from './new-tab-ui'
import { goToWorkspaceTab } from './new-tab-open'

const MAX_OTHER_TABS = 5
const MAX_CLOSED = 5

type OtherTab = { worktreeId: string; workspaceName: string; tab: BrowserWorkspace }

/** Browser tabs open in this window's other workspaces (not a teammate's), newest first. */
function otherWorkspaceTabs(
  tabsByWorktree: Readonly<Record<string, BrowserWorkspace[]>>,
  worktreeId: string
): OtherTab[] {
  const state = useAppStore.getState()
  return ownWorkspaceEntries(tabsByWorktree)
    .filter(([id]) => id !== worktreeId)
    .flatMap(([id, tabs]): OtherTab[] => {
      const worktree = state.getKnownWorktreeById(id)
      if (!worktree) {
        return []
      }
      const workspaceName = resolveWorktreeDisplayName(worktree)
      return tabs
        .filter((tab) => tab.url && !isBlankBrowserUrl(tab.url))
        .map((tab) => ({ worktreeId: id, workspaceName, tab }))
    })
    .sort((a, b) => b.tab.createdAt - a.tab.createdAt)
    .slice(0, MAX_OTHER_TABS)
}

/** Recomputes only when the tabs record changes, so the list keeps its identity between reads. */
function createOtherWorkspaceTabsSelector(
  worktreeId: string
): (tabsByWorktree: Readonly<Record<string, BrowserWorkspace[]>>) => OtherTab[] {
  let lastTabsByWorktree: Readonly<Record<string, BrowserWorkspace[]>> | null = null
  let lastTabs: OtherTab[] = []
  return (tabsByWorktree) => {
    if (tabsByWorktree !== lastTabsByWorktree) {
      lastTabsByWorktree = tabsByWorktree
      lastTabs = otherWorkspaceTabs(tabsByWorktree, worktreeId)
    }
    return lastTabs
  }
}

function useOtherWorkspaceTabs(worktreeId: string): OtherTab[] {
  // Lists every other workspace's tabs, so it wakes on any change to the tabs record.
  const select = useMemo(() => createOtherWorkspaceTabsSelector(worktreeId), [worktreeId])
  return useAppStoreKey('browserTabsByWorktree', select)
}

export function hostAndPath(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`
  } catch {
    return url
  }
}

/** "Open in other workspaces" rows, then a line of "Recently closed" chips. */
export function OtherTabsSection({
  worktreeId,
  showClosed,
  onOpenUrl
}: {
  worktreeId: string
  showClosed: boolean
  onOpenUrl: (url: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const others = useOtherWorkspaceTabs(worktreeId)
  const closedAll = useAppStoreKey(
    'recentlyClosedBrowserTabsByWorktree',
    (byWorktree) => byWorktree[worktreeId]
  )
  const closed = showClosed
    ? (closedAll ?? [])
        .filter((entry) => !isBlankBrowserUrl(entry.workspace.url))
        .slice(0, MAX_CLOSED)
    : []
  if (others.length === 0 && closed.length === 0) {
    return null
  }
  return (
    <FleetNewTabSection
      label={
        others.length > 0
          ? t('fleet.browserNewTab.otherWorkspaces', 'Open in other workspaces')
          : t('fleet.browserNewTab.tabs', 'Tabs')
      }
    >
      <div className="flex flex-col gap-px">
        {others.map(({ worktreeId: otherId, workspaceName, tab }) => (
          <FleetRowWithActions
            key={tab.id}
            row={
              <BrowserNewTabRow
                icon={
                  <BrowserFavicon
                    faviconUrl={tab.faviconUrl}
                    className="size-5"
                    fallbackClassName="text-muted-foreground"
                  />
                }
                title={tab.title || hostAndPath(tab.url)}
                detail={
                  <>
                    <span className="font-mono">{hostAndPath(tab.url)}</span>
                    {` · ${t('fleet.browserNewTab.inWorkspace', 'in {{name}}', { name: workspaceName })}`}
                  </>
                }
                trailing={
                  <span className="hidden shrink-0 items-center gap-0.5 text-xs text-muted-foreground @md:inline-flex">
                    {t('fleet.browserNewTab.goToTab', 'Go to tab')}
                    <ChevronRight className="size-3.5" />
                  </span>
                }
                onOpen={() => goToWorkspaceTab(otherId, tab.id)}
              />
            }
            actions={
              <button
                type="button"
                onClick={() => onOpenUrl(tab.url)}
                className={cn(
                  'mr-12 rounded-md bg-background px-2 py-1 text-xs text-muted-foreground hover:text-foreground',
                  FOCUS_RING
                )}
              >
                {t('fleet.browserNewTab.openHere', 'Open here')}
              </button>
            }
          />
        ))}
      </div>
      {closed.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2 text-xs text-muted-foreground">
          <span className="mr-0.5 inline-flex items-center gap-1.5 text-muted-foreground/80">
            <Clock className="size-3.5" aria-hidden />
            {t('fleet.browserNewTab.recentlyClosed', 'Recently closed')}
          </span>
          {closed.map((entry) => (
            <button
              key={entry.workspace.id}
              type="button"
              title={t('fleet.browserNewTab.reopen', 'Reopen {{url}}', {
                url: entry.workspace.url
              })}
              onClick={() =>
                useAppStore.getState().reopenClosedBrowserTab(worktreeId, entry.workspace.id)
              }
              className={cn(
                'inline-flex max-w-52 items-center rounded-full border border-border px-2.5 py-0.5 hover:bg-accent hover:text-foreground',
                FOCUS_RING
              )}
            >
              <span className="truncate">
                {entry.workspace.title || hostAndPath(entry.workspace.url)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </FleetNewTabSection>
  )
}
