// Forca fork (FOR-543): which tab is a workspace's fixed Tasks tab. It is the workspace's first
// browser tab at a forca://tasks address (a Forca page tab, forca-url/page-tab/), made the first
// time the sidebar's Tasks row or a Tasks link opens it.
import { useAppStore } from '@/store'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { forcaTabPageOf } from '../../forca-url/page-tab/forca-page-tab'
import { setTasksTabKeeper } from './tasks-tab-keep-port'

export const TASKS_TAB_URL = 'forca://tasks'

/** The browser tab id of the workspace's Tasks tab, or null while it has none. */
export function tasksBrowserTabId(tabs: readonly BrowserWorkspace[] | undefined): string | null {
  return tabs?.find((tab) => forcaTabPageOf(tab.url)?.kind === 'tasks')?.id ?? null
}

/** True for the unified tab that shows the workspace's Tasks tab. */
export function isTasksTabEntry(
  pages: readonly BrowserWorkspace[] | undefined,
  tab: Pick<Tab, 'contentType' | 'entityId'>
): boolean {
  return tab.contentType === 'browser' && tab.entityId === tasksBrowserTabId(pages)
}

/** True for the workspace's Tasks tab: it shows no close button anywhere. */
export function useIsTasksTab(
  worktreeId: string,
  tab: Pick<Tab, 'contentType' | 'entityId'> | null | undefined
): boolean {
  return useAppStoreEntry('browserTabsByWorktree', worktreeId, (pages) =>
    tab ? isTasksTabEntry(pages, tab) : false
  )
}

/** The unified tab id of the workspace's Tasks tab, or null. */
export function tasksUnifiedTabId(
  state: Pick<AppState, 'browserTabsByWorktree' | 'unifiedTabsByWorktree'>,
  worktreeId: string
): string | null {
  const browserTabId = tasksBrowserTabId(state.browserTabsByWorktree[worktreeId])
  if (!browserTabId) {
    return null
  }
  return (
    (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (tab) => tab.contentType === 'browser' && tab.entityId === browserTabId
    )?.id ?? null
  )
}

/** The workspace whose Tasks tab this is, by its browser tab id or its unified tab id. */
function workspaceKeepingTab(tabId: string): string | null {
  const state = useAppStore.getState()
  for (const [worktreeId, tabs] of Object.entries(state.browserTabsByWorktree)) {
    const browserTabId = tasksBrowserTabId(tabs)
    if (
      browserTabId === tabId ||
      (browserTabId && tasksUnifiedTabId(state, worktreeId) === tabId)
    ) {
      return worktreeId
    }
  }
  return null
}

/** Mount once at startup: the store's closes then keep each workspace's Tasks tab. */
export function registerTasksTabKeeper(): () => void {
  return setTasksTabKeeper(workspaceKeepingTab)
}
