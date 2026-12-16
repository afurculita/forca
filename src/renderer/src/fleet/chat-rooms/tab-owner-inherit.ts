import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

const TAB_WAIT_MS = 10_000

/**
 * Seam in upstream's "open beside this page" (a link with target=_blank, window.open, Open Link in
 * New Tab): a page opened by a chat's page joins the same chat, so it lists under that chat too.
 */
export function inheritFleetChatOwner(
  worktreeId: string,
  openerTabId: string | null,
  newBrowserTabId: string
): void {
  if (!openerTabId) {
    return
  }
  const owners = useChatTabOwners.getState()
  const link = workspaceOwners(owners.byWorkspace, worktreeId).links[openerTabId]
  if (!link) {
    return
  }
  const tryLink = (state: AppState): boolean => {
    const tab = state.unifiedTabsByWorktree[worktreeId]?.find(
      (entry) => entry.contentType === 'browser' && entry.entityId === newBrowserTabId
    )
    if (tab) {
      useChatTabOwners.getState().link(worktreeId, tab.id, link.chat, link.by)
    }
    return tab !== undefined
  }
  if (tryLink(useAppStore.getState())) {
    return
  }
  // The tab strip can add the tab a moment after the page is made.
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
