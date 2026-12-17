import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { workspaceOwners, type TabOwnerLink } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { linkPopupToView } from './loose-tree-actions'

const TAB_WAIT_MS = 10_000

/**
 * Seam in upstream's "open beside this page" (a link with target=_blank, window.open, Open Link in
 * New Tab): a page opened by a chat's page joins the same chat, under the page that opened it.
 */
export function inheritFleetChatOwner(
  worktreeId: string,
  openerTabId: string | null,
  newBrowserTabId: string
): void {
  if (!openerTabId) {
    return
  }
  const link = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[
    openerTabId
  ]
  if (link) {
    linkBrowserTabOwnerWhenReady(worktreeId, newBrowserTabId, { ...link, from: openerTabId })
    return
  }
  // No chat owns the opener: the page still sits under it (fleet/plans/room-tree.md, step 6).
  whenBrowserStripTab(worktreeId, newBrowserTabId, (tabId) =>
    linkPopupToView(worktreeId, openerTabId, tabId)
  )
}

/**
 * Links the strip tab of a browser tab to a chat once the tab is in the strip, which can be a
 * moment after the page is made. Gives up after 10 seconds.
 */
export function linkBrowserTabOwnerWhenReady(
  worktreeId: string,
  browserTabId: string,
  link: Pick<TabOwnerLink, 'chat' | 'by'> & { from?: string | null }
): void {
  whenBrowserStripTab(worktreeId, browserTabId, (tabId) =>
    useChatTabOwners.getState().link(worktreeId, tabId, link.chat, link.by, { from: link.from })
  )
}

/** Calls `then` with the strip tab of a browser tab once it is there. Gives up after 10 seconds. */
export function whenBrowserStripTab(
  worktreeId: string,
  browserTabId: string,
  then: (tabId: string) => void
): void {
  const tryLink = (state: Pick<AppState, 'unifiedTabsByWorktree'>): boolean => {
    const tab = state.unifiedTabsByWorktree[worktreeId]?.find(
      (entry) => entry.contentType === 'browser' && entry.entityId === browserTabId
    )
    if (tab) {
      then(tab.id)
    }
    return tab !== undefined
  }
  if (tryLink(useAppStore.getState())) {
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    if (tryLink(useAppStore.getState())) {
      stop()
      if (timer !== null) {
        clearTimeout(timer)
      }
    }
  })
  timer = setTimeout(stop, TAB_WAIT_MS)
}
