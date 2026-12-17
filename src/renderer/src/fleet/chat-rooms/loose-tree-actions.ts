import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { translate } from '@/i18n/i18n'
import { workspaceLooseLinks } from './loose-tree-model'
import { useLooseTrees } from './loose-tree-store'
import { isSharedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

// Forca fork (fleet/plans/room-tree.md, step 6): what is opened from a view no chat owns sits
// under it. Three ways in: + on the view's row, a link or popup from a page, and a URL clicked
// in a terminal.

/** How long after + or a terminal click a new tab still counts as opened from that view. */
const OPENED_FROM_MS = 8000

let pendingPlus: { worktreeId: string; parent: string; at: number } | null = null
let lastTerminalClick: { tabId: string; at: number } | null = null

/** A view no chat owns and no room shares: the only kind that grows a loose tree. */
export function isFreeView(worktreeId: string, tabId: string): boolean {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  return !owners.links[tabId] && !isSharedTab(owners, tabId)
}

/** + on a Tabs row: a new page or terminal in the view's pane, under that view. */
export function openFromView(
  worktreeId: string,
  parentTabId: string,
  kind: 'browser' | 'terminal'
) {
  const state = useAppStore.getState()
  const parent = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
    (tab) => tab.id === parentTabId
  )
  if (!parent) {
    return
  }
  pendingPlus = { worktreeId, parent: parentTabId, at: Date.now() }
  if (kind === 'terminal') {
    void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, parent.groupId)
    return
  }
  void state.openNewBrowserTabInActiveWorkspace(parent.groupId).catch((error: unknown) => {
    pendingPlus = null
    toast.error(
      error instanceof Error
        ? error.message
        : translate('fleet.chatRooms.newPageFailed', 'Could not open a new page')
    )
  })
}

/** The watcher's pointer seam: remembers a click inside a terminal (a URL there opens a page). */
export function noteTerminalClick(target: Element): void {
  const tabId = target.closest('[data-terminal-tab-id]')?.getAttribute('data-terminal-tab-id')
  lastTerminalClick = tabId ? { tabId, at: Date.now() } : null
}

/** Whether a new tab in this workspace might be opened from a view, so the watcher looks. */
export function mayOpenFromView(worktreeId: string): boolean {
  const now = Date.now()
  return (
    (pendingPlus?.worktreeId === worktreeId && now - pendingPlus.at < OPENED_FROM_MS) ||
    (lastTerminalClick !== null && now - lastTerminalClick.at < OPENED_FROM_MS) ||
    Object.keys(workspaceLooseLinks(useLooseTrees.getState().byWorkspace, worktreeId)).length > 0
  )
}

/** The watcher's seam for a new tab no chat took: records the view it was opened from, if any. */
export function linkNewTabToView(state: AppState, worktreeId: string, tab: Tab): void {
  const now = Date.now()
  const live = new Set((state.unifiedTabsByWorktree[worktreeId] ?? []).map((entry) => entry.id))
  let parent: string | null = null
  if (pendingPlus?.worktreeId === worktreeId && now - pendingPlus.at < OPENED_FROM_MS) {
    parent = pendingPlus.parent
    pendingPlus = null
  } else if (
    tab.contentType === 'browser' &&
    lastTerminalClick &&
    now - lastTerminalClick.at < OPENED_FROM_MS &&
    live.has(lastTerminalClick.tabId)
  ) {
    parent = lastTerminalClick.tabId
    lastTerminalClick = null
  }
  if (parent && parent !== tab.id && live.has(parent) && isFreeView(worktreeId, parent)) {
    useLooseTrees.getState().add(worktreeId, tab.id, parent)
  }
}

/** The popup seam: a page opened from a page no chat owns sits under it. */
export function linkPopupToView(worktreeId: string, openerTabId: string, tabId: string): void {
  if (isFreeView(worktreeId, openerTabId)) {
    useLooseTrees.getState().add(worktreeId, tabId, openerTabId)
  }
}

/**
 * "Let it act" made a chat for `rootId`, and the chat owns it now. The views opened under it join
 * the chat too, each under the same parent, so the room's tree keeps their shape.
 */
export function moveLooseTreeIntoChat(worktreeId: string, rootId: string, chat: ChatKey): void {
  const owners = useChatTabOwners.getState()
  for (const view of useLooseTrees.getState().take(worktreeId, rootId)) {
    owners.link(worktreeId, view.tabId, chat, 'user', { at: view.at, from: view.from })
  }
}
