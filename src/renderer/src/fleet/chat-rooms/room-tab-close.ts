import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'
import type { TabBarItemActions } from '@/components/tab-bar/model/use-tab-bar-item-actions'
import { canUndoSharedClose } from './shared-tabs-model'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

function liveTabIds(worktreeId: string): Set<string> {
  return new Set(
    (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => tab.id)
  )
}

/** Reopens the shared page or file the person just closed and shares it again. */
function undoSharedClose(
  worktreeId: string,
  kind: 'browser' | 'editor',
  closedBefore: number
): void {
  const state = useAppStore.getState()
  const kinds = state.recentlyClosedTabKindsByWorktree[worktreeId] ?? []
  // Only while the closed tab is still the newest one ⌘⇧T would bring back. The list keeps 30.
  if (kinds[0] !== kind || kinds.length !== Math.min(closedBefore + 1, 30)) {
    return
  }
  const before = liveTabIds(worktreeId)
  if (!state.reopenClosedTab(worktreeId)) {
    return
  }
  const reopened = (): string | undefined =>
    [...liveTabIds(worktreeId)].find((id) => !before.has(id))
  const found = reopened()
  if (found) {
    shareReopened(worktreeId, found)
    return
  }
  // The reopened tab can land a moment later.
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    const id = reopened()
    if (id) {
      stop()
      clearTimeout(timer)
      shareReopened(worktreeId, id)
    }
  })
  const timer = setTimeout(stop, 5000)
}

/**
 * Shares a reopened tab again. The owner watch links a new tab to the room on screen as it lands,
 * which can come just after this, so a link in the next few seconds is turned back into a share.
 */
function shareReopened(worktreeId: string, tabId: string): void {
  useChatTabOwners.getState().share(worktreeId, tabId)
  const stop = useChatTabOwners.subscribe((owners) => {
    if (workspaceOwners(owners.byWorkspace, worktreeId).links[tabId]) {
      stop()
      clearTimeout(timer)
      owners.share(worktreeId, tabId)
    }
  })
  const timer = setTimeout(stop, 3000)
}

/** Calls `then` once the tab is gone from the workspace. Gives up after a few seconds: an unsaved
 *  file's "Save?" can keep it open, and then nothing closed. */
function whenTabGone(worktreeId: string, unifiedTabId: string, then: () => void): void {
  if (!liveTabIds(worktreeId).has(unifiedTabId)) {
    then()
    return
  }
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    if (!liveTabIds(worktreeId).has(unifiedTabId)) {
      stop()
      clearTimeout(timer)
      then()
    }
  })
  const timer = setTimeout(stop, 5000)
}

/**
 * The person closed a shared tab from the strip: it is gone from every room, so say so. Pages and
 * files get Undo; a closed terminal's process is gone, so it gets none.
 */
function closeShared(worktreeId: string, unifiedTabId: string, close: () => void): void {
  const tab = (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).find(
    (item) => item.id === unifiedTabId
  )
  const shared = isSharedTab(
    workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    unifiedTabId
  )
  // Counted before the close: the closed list grows a moment after the tab leaves the strip.
  const closedBefore = (useAppStore.getState().recentlyClosedTabKindsByWorktree[worktreeId] ?? [])
    .length
  close()
  if (!tab || !shared) {
    return
  }
  const kind = tab.contentType
  whenTabGone(worktreeId, unifiedTabId, () => {
    toast.message(translate('fleet.chatRooms.shared.closedToast', 'Closed in all rooms'), {
      action: canUndoSharedClose(kind)
        ? {
            label: translate('fleet.chatRooms.shared.undo', 'Undo'),
            onClick: () => undoSharedClose(worktreeId, kind, closedBefore)
          }
        : undefined
    })
  })
}

/**
 * Closes a tab from a sidebar row or a room's header. A shared one says "Closed in all rooms",
 * with Undo for pages and files, as the strip did.
 */
export function closeTabWithSharedToast(worktreeId: string, tabId: string): void {
  // The normal close command, so pages and files land in the closed list Undo and ⌘⇧T reopen.
  closeShared(worktreeId, tabId, () =>
    dispatchWorkspaceTabCommand({ type: 'close', target: { kind: 'tab', worktreeId, tabId } })
  )
}

/**
 * Forca fork: the strip's close actions, with "Closed in all rooms" after the person closes a
 * shared tab. Only in a room's right pane (`active`); elsewhere the actions pass through.
 */
export function withSharedCloseToast(
  actions: TabBarItemActions,
  worktreeId: string,
  unifiedTabByVisibleId: ReadonlyMap<string, { id: string }>,
  active: boolean
): TabBarItemActions {
  if (!active) {
    return actions
  }
  const unifiedOf = (visibleId: string): string =>
    unifiedTabByVisibleId.get(visibleId)?.id ?? visibleId
  return {
    ...actions,
    close: (tabId) => closeShared(worktreeId, unifiedOf(tabId), () => actions.close(tabId)),
    closeFile: (fileId) =>
      closeShared(worktreeId, unifiedOf(fileId), () => actions.closeFile(fileId)),
    closeBrowserTab: (tabId) =>
      closeShared(worktreeId, unifiedOf(tabId), () => actions.closeBrowserTab(tabId))
  }
}
