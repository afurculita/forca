import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Tab, TabGroup } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { useRoomBottomPane } from './room-bottom-pane-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { moveTabsToGroup } from './chat-room-actions'
import { closeRoomRightPane } from './room-pane-close'
import { livingChatKeys, roomHiddenPaneIds, roomRightPanes } from './room-right-panes'
import { useChatRoomView } from './use-chat-room-view'

/**
 * Forca fork (LOCAL-313): the panes the room on screen shows on its right side, first to last.
 * Other rooms' own splits and a folded bottom pane are left out. Empty with no room on screen.
 */
export function useShownRoomRightPanes(worktreeId: string): string[] {
  const view = useChatRoomView(worktreeId)
  const layout = useAppStoreKey('layoutByWorktree', (all) => all[worktreeId])
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const byRoom = useRoomOwnPanes((s) => s.byRoom)
  const bottom = useRoomBottomPane((s) => (view ? s.byRoom[view.chat] : undefined))
  return useMemo(() => {
    if (!view) {
      return []
    }
    const hidden = roomHiddenPaneIds({
      layout,
      view,
      byRoom,
      living: livingChatKeys(tabs ?? []),
      bottom
    })
    return roomRightPanes(layout, view).filter((id) => !hidden.includes(id))
  }, [bottom, byRoom, layout, tabs, view])
}

/** Whether a pane takes this view: a split pane may be set to take only some kinds. */
export function paneTakesView(groups: readonly TabGroup[], groupId: string, tab: Tab): boolean {
  return paneTakesKind(groups, groupId, paneTabKindOf(tab.contentType, tab.viewMode))
}

/**
 * Moves a room's view into another of its panes and shows it there. A pane the move leaves empty
 * closes, as dragging a strip's last tab out of a pane did.
 */
export function moveViewToPane(worktreeId: string, tabId: string, groupId: string): void {
  const tabsNow = (): Tab[] => useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const from = tabsNow().find((tab) => tab.id === tabId)?.groupId
  if (!from || from === groupId) {
    return
  }
  // The same move a strip tab dropped on the pane made; it lands a moment later.
  moveTabsToGroup(worktreeId, [{ tabId, groupId }], () => {
    if (tabsNow().find((tab) => tab.id === tabId)?.groupId !== groupId) {
      return
    }
    useAppStore.getState().activateTab(tabId, { worktreeId })
    useAppStore.getState().focusGroup(worktreeId, groupId)
    if (!tabsNow().some((tab) => tab.groupId === from)) {
      closeRoomRightPane(worktreeId, from)
    }
  })
}
