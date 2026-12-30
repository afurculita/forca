import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { chatSideTabIds, chatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { askBeforeClosingRoomRoot, isRoomRootTab } from './room-root-close'
import { canUndoSharedClose, terminalCloseForRoom } from './shared-tabs-model'
import { closeChipTab } from './chat-chips-actions'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'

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
  if (kinds[0]?.kind !== kind || kinds.length !== Math.min(closedBefore + 1, 30)) {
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
 * In a room, the tab the person closes is replaced by its neighbour in the same part (the next
 * one in the tab row, else the one before), not by a hidden opener or the last tab used.
 */
function showNeighbourFirst(worktreeId: string, tabId: string): void {
  const state = useAppStore.getState()
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  const groupId = findTab(state, worktreeId, tabId)?.groupId
  const pane = state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)
  if (
    !view ||
    !pane ||
    pane.activeTabId !== tabId ||
    !roomRightPanes(state.layoutByWorktree[worktreeId], view).includes(pane.id)
  ) {
    return
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const shown = chatSideTabIds({
    order: pane.tabOrder,
    links: owners.links,
    shared: owners.shared,
    chat: view.chat
  })
  const index = shown.indexOf(tabId)
  const next = index !== -1 ? (shown[index + 1] ?? shown[index - 1]) : undefined
  if (next) {
    state.activateTab(next, { worktreeId })
  }
}

/** A shared terminal closes in every room and its process ends, so the person is asked first. */
function askBeforeClosingSharedTerminal(close: () => void): void {
  toast.message(
    translate('fleet.chatRooms.shared.closeAsk', 'Close this shared terminal in all rooms?'),
    {
      description: translate(
        'fleet.chatRooms.shared.closeAskBody',
        'It is shared, so it closes in every room and what runs in it stops.'
      ),
      duration: 10_000,
      action: {
        label: translate('fleet.chatRooms.shared.closeInAll', 'Close in all rooms'),
        onClick: close
      },
      cancel: { label: translate('fleet.chatRooms.shared.keep', 'Keep it'), onClick: () => {} }
    }
  )
}

/**
 * Forca fork (rooms-simplify.md step 1): the one way a tab closes, for a row's ✕, the row menu's
 * "Close Tab", the strip's ✕ and ⌘W (the close command's seam). In a room its neighbour shows
 * next. A page room's parent and a shared terminal ask first; a shared page or file closes and says so, with Undo.
 */
export function closeRoomTab(worktreeId: string, unifiedTabId: string, close: () => void): void {
  const tab = findTab(useAppStore.getState(), worktreeId, unifiedTabId)
  const shared = isSharedTab(
    workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
    unifiedTabId
  )
  const closeNow = (): void => {
    showNeighbourFirst(worktreeId, unifiedTabId)
    close()
  }
  // A page room's parent: closing it ends the room, so the person picks how.
  if (askBeforeClosingRoomRoot(worktreeId, unifiedTabId, close)) {
    return
  }
  if (!tab || !shared) {
    closeNow()
    return
  }
  const kind = tab.contentType
  if (kind === 'terminal') {
    askBeforeClosingSharedTerminal(closeNow)
    return
  }
  // Counted before the close: the closed list grows a moment after the tab leaves the strip.
  const closedBefore = (useAppStore.getState().recentlyClosedTabKindsByWorktree[worktreeId] ?? [])
    .length
  closeNow()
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
 * Forca fork (seam in terminal-keyboard-action-dispatch.ts): ⌘W in a terminal with one pane would
 * end the tab the terminal's own way, past closeRoomTab. A shared terminal or a room's parent
 * closes through the close command instead, so the person is asked first. True when it took the
 * close; false leaves it to the terminal.
 */
export function closeTerminalThroughRoom(
  worktreeId: string,
  terminalTabId: string,
  paneCount: number
): boolean {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const tabId = terminalCloseForRoom({
    tabs: useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? [],
    terminalTabId,
    paneCount,
    asks: (id) => isSharedTab(owners, id) || isRoomRootTab(worktreeId, id)
  })
  if (!tabId) {
    return false
  }
  closeChipTab(worktreeId, tabId)
  return true
}
