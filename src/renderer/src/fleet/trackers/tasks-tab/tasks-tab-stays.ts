// Forca fork (FOR-543): a Tasks tab never leaves Tasks. A web address typed in its address bar, or a
// file dropped on it, opens in a new tab beside it instead, and its address bar goes back to Tasks.
// The store refuses the address change too (keepsForcaPageAddress), for anything that skips this.
import { useAppStore } from '@/store'
import { ORCA_BROWSER_BLANK_URL } from '../../../../../shared/browser/browser-blank-page'
import type { BrowserPageDocLocation } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { isTasksTabAddress } from '../../forca-url/page-tab/forca-page-tab'
import { findBrowserPage } from '../../forca-url/page-tab/page-tab-address'
import { placePageOpenedFromPage } from '../../chat-rooms/room-placement'

function tasksPage(
  pageId: string
): { worktreeId: string; workspaceId: string; url: string } | null {
  const page = findBrowserPage(pageId)
  return page && isTasksTabAddress(page.url) ? page : null
}

function openBeside(
  worktreeId: string,
  workspaceId: string,
  url: string,
  docLocation?: BrowserPageDocLocation
): void {
  const state = useAppStore.getState()
  const opener =
    (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (tab) => tab.contentType === 'browser' && tab.entityId === workspaceId
    )?.id ?? null
  const created = state.createBrowserTab(worktreeId, url, {
    activate: true,
    ...(docLocation ? { docLocation } : {})
  })
  placePageOpenedFromPage(worktreeId, opener, created.id)
}

/** True when the address went to a new tab, so the Tasks tab's own load stops there. */
export function opensBesideTasksTab(
  pageId: string,
  worktreeId: string,
  url: string,
  setAddressBarValue: (value: string) => void
): boolean {
  const page = tasksPage(pageId)
  if (!page || isTasksTabAddress(url)) {
    return false
  }
  setAddressBarValue(page.url)
  openBeside(worktreeId, page.workspaceId, url)
  return true
}

/** True when a document asked for in a Tasks tab opened in a new tab instead of replacing it. */
export function opensDocBesideTasksTab(
  pageId: string,
  docLocation: BrowserPageDocLocation
): boolean {
  const page = tasksPage(pageId)
  if (!page) {
    return false
  }
  openBeside(page.worktreeId, page.workspaceId, ORCA_BROWSER_BLANK_URL, docLocation)
  return true
}
