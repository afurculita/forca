import { useAppStore } from '@/store/index'
import { activateTabNumberShortcut } from '@/lib/keyboard/tab-number-shortcuts'
import { toVisibleTabType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { stepTabId } from '../chat-rooms/chat-room-model'
import { sidebarTabIds, sidebarTabKeysOn } from './sidebar-tab-keys'

/**
 * Seam for next and previous tab (fleet/plans/no-tab-strip.md, step 4): step from the focused
 * pane's tab to the next row in the sidebar, wrapping at the ends. `same-type` skips rows of
 * other kinds. The tab then shows in its own pane, which takes focus. False when the keys keep
 * upstream's order (see sidebarTabNumberTarget).
 */
export function stepSidebarTab(direction: number, scope: 'same-type' | 'all-types'): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (state.activeView !== 'terminal' || !worktreeId || !sidebarTabKeysOn(worktreeId)) {
    return false
  }
  const order = sidebarTabIds(worktreeId)
  if (order.length === 0) {
    return false
  }
  const tabs = new Map((state.unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => [tab.id, tab]))
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  const current =
    state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null
  const currentTab = current ? tabs.get(current) : undefined
  const kind = currentTab ? toVisibleTabType(currentTab.contentType) : null
  const candidates =
    scope === 'same-type' && kind
      ? order.filter((id) => {
          const tab = tabs.get(id)
          return tab !== undefined && toVisibleTabType(tab.contentType) === kind
        })
      : order
  const next = stepTabId(candidates, current, direction < 0 ? -1 : 1)
  if (next && next !== current) {
    activateTabNumberShortcut(order.indexOf(next), worktreeId)
  }
  return true
}
