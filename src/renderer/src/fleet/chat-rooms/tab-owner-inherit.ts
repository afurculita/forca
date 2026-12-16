import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { workspaceOwners, type TabOwnerLink } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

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
  }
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
  const tryLink = (state: AppState): boolean => {
    const tab = state.unifiedTabsByWorktree[worktreeId]?.find(
      (entry) => entry.contentType === 'browser' && entry.entityId === browserTabId
    )
    if (tab) {
      useChatTabOwners.getState().link(worktreeId, tab.id, link.chat, link.by, { from: link.from })
    }
    return tab !== undefined
  }
  if (tryLink(useAppStore.getState())) {
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = useAppStore.subscribe((state) => {
    if (tryLink(state)) {
      stop()
      if (timer !== null) {
        clearTimeout(timer)
      }
    }
  })
  timer = setTimeout(stop, TAB_WAIT_MS)
}
