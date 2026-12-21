import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { currentChatRoomView, moveTabsToGroup } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { moveLooseTabsOutOfRoom } from './room-move'
import { roomPaneIds } from './room-move-model'
import { findTab } from './workspace-tabs'
import { isSharedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

function undoLabel(): string {
  return translate('fleet.chatRooms.shared.undo', 'Undo')
}

/**
 * A tab shared from outside the rooms' panes (from Tabs) moves to their main right pane, where the
 * pane takes it, so every room shows it.
 */
function bringIntoRoomSide(worktreeId: string, tabId: string): void {
  const state = useAppStore.getState()
  const panes = useChatRooms.getState().panes[worktreeId]
  const tab = findTab(state, worktreeId, tabId)
  const groups = state.groupsByWorktree[worktreeId] ?? []
  if (
    !panes ||
    !tab ||
    !groups.some((group) => group.id === panes.right) ||
    roomPaneIds(state.layoutByWorktree[worktreeId], panes).includes(tab.groupId) ||
    !paneTakesKind(groups, panes.right, paneTabKindOf(tab.contentType, tab.viewMode))
  ) {
    return
  }
  moveTabsToGroup(worktreeId, [{ tabId, groupId: panes.right }], () => {})
}

/**
 * Shows a tab in every room of the workspace. Undo gives it back to the chat that owned it, or
 * back to Tabs (and out of the rooms' panes) when it came from there.
 */
export function shareTabWithAllRooms(worktreeId: string, tabId: string): void {
  const owners = useChatTabOwners.getState()
  const before = workspaceOwners(owners.byWorkspace, worktreeId).links[tabId] ?? null
  owners.share(worktreeId, tabId)
  bringIntoRoomSide(worktreeId, tabId)
  toast.message(translate('fleet.chatRooms.shared.sharedToast', 'Shared with all rooms'), {
    action: {
      label: undoLabel(),
      onClick: () => {
        const now = useChatTabOwners.getState()
        if (!isSharedTab(workspaceOwners(now.byWorkspace, worktreeId), tabId)) {
          return
        }
        if (before) {
          now.link(worktreeId, tabId, before.chat, before.by, { at: before.at })
        } else {
          now.unshare(worktreeId, tabId)
          moveLooseTabsOutOfRoom(worktreeId)
        }
      }
    }
  })
}

/**
 * Gives a shared tab to a room (`chat`, else the room on screen): it leaves every other room. Undo
 * shares it again.
 */
export function giveSharedTabToRoom(worktreeId: string, tabId: string, chat?: ChatKey): void {
  const to = chat ?? currentChatRoomView(worktreeId)?.chat
  const owners = useChatTabOwners.getState()
  if (!to || !isSharedTab(workspaceOwners(owners.byWorkspace, worktreeId), tabId)) {
    return
  }
  owners.link(worktreeId, tabId, to, 'user')
  toast.message(translate('fleet.chatRooms.shared.givenToast', 'Now only in this room'), {
    action: {
      label: undoLabel(),
      onClick: () => {
        const link = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[
          tabId
        ]
        if (link?.chat === to) {
          useChatTabOwners.getState().share(worktreeId, tabId)
        }
      }
    }
  })
}
