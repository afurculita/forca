import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { kindsSentence } from '../pane-tab-kinds/pane-tab-kinds-hooks'
import { paneTabKindOf, paneTakesKind, type PaneTabKind } from '../pane-tab-kinds/pane-tab-kinds'
import { moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { chatSideView } from './chat-room-model'
import { putBackTarget } from './room-parts-model'
import { roomHiddenPaneIds, roomRightPanes } from './room-right-panes'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { freshToast } from './fresh-toast'

/**
 * Forca fork: "Put back" on a part of a room's right side (fleet/plans/rooms-simplify.md, step 7).
 * All its tabs join the part before it (the first part's join the one after), then the empty pane
 * closes. Nothing closes but the pane. When that part refuses a kind among them, nothing moves and
 * a toast says why. When it was the room's main right pane, the part it joins takes that role.
 * False when the pane is not one of the parts.
 */
export function closeRoomRightPane(worktreeId: string, groupId: string): boolean {
  const panes = useChatRooms.getState().panes[worktreeId]
  const state = useAppStore.getState()
  if (!panes) {
    return false
  }
  const layout = state.layoutByWorktree[worktreeId]
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const view = chatSideView(state, useChatRooms.getState(), worktreeId)
  // Only parts the room on screen draws are next to it.
  const hidden = view
    ? roomHiddenPaneIds({
        layout,
        view,
        tabs,
        owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId),
        lowerHidden: useChatRooms.getState().rooms[view.chat]?.lowerHidden === true
      })
    : []
  const neighbour = putBackTarget(
    roomRightPanes(layout, panes).filter((id) => id === groupId || !hidden.includes(id)),
    groupId
  )
  if (!neighbour) {
    return false
  }
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const leaving = tabs.filter((tab) => tab.groupId === groupId)
  const refused = new Set<PaneTabKind>()
  for (const tab of leaving) {
    const kind = paneTabKindOf(tab.contentType, tab.viewMode)
    if (!paneTakesKind(groups, neighbour, kind)) {
      refused.add(kind)
    }
  }
  if (refused.size > 0) {
    freshToast('room-put-back-refused', () =>
      toast(
        translate(
          'fleet.chatRooms.pane.putBackRefused',
          'Can’t put back: the part it joins takes no {{kinds}}. Move them first.',
          { kinds: kindsSentence([...refused]) }
        )
      )
    )
    return true
  }
  if (panes.right === groupId) {
    useChatRooms.getState().setPanes(worktreeId, { left: panes.left, right: neighbour })
  }
  moveTabsToGroup(
    worktreeId,
    leaving.map((tab) => ({ tabId: tab.id, groupId: neighbour })),
    () => useAppStore.getState().closeEmptyGroup(worktreeId, groupId)
  )
  return true
}
