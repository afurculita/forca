import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Tab, TabGroup } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { moveTabsToGroup } from './chat-room-actions'
import { closeRoomRightPane } from './room-pane-close'
import { roomRightPanes } from './room-right-panes'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomHiddenPanes } from './use-room-hidden-panes'
import { useRoomRootSide } from './use-room-root'

/**
 * Forca fork (LOCAL-313): the parts the room on screen draws on its right side, first to last.
 * Parts with nothing for it, and lower parts ⌘J hid, are left out. Empty with no room on screen.
 */
export function useShownRoomRightPanes(worktreeId: string): string[] {
  const view = useChatRoomView(worktreeId)
  const layout = useAppStoreKey('layoutByWorktree', (all) => all[worktreeId])
  const hidden = useRoomHiddenPanes(worktreeId, view, layout)
  // A page room's parent is its left, not a part (step 6b).
  const rootSide = useRoomRootSide(worktreeId, view)
  return useMemo(
    () =>
      view
        ? roomRightPanes(layout, view).filter(
            (id) => !hidden.has(id) && id !== rootSide?.pane && !rootSide?.hide.includes(id)
          )
        : [],
    [hidden, layout, rootSide, view]
  )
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
