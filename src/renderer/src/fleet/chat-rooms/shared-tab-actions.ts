import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { currentChatRoomView } from './chat-room-actions'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

function undoLabel(): string {
  return translate('fleet.chatRooms.shared.undo', 'Undo')
}

/** Shows a tab in every room of the workspace. Undo gives it back to the chat that owned it. */
export function shareTabWithAllRooms(worktreeId: string, tabId: string): void {
  const owners = useChatTabOwners.getState()
  const before = workspaceOwners(owners.byWorkspace, worktreeId).links[tabId] ?? null
  owners.share(worktreeId, tabId)
  toast.message(translate('fleet.chatRooms.shared.sharedToast', 'Shared with all rooms'), {
    action: {
      label: undoLabel(),
      onClick: () => {
        const now = useChatTabOwners.getState()
        if (!isSharedTab(workspaceOwners(now.byWorkspace, worktreeId), tabId)) {
          return
        }
        if (before) {
          now.link(worktreeId, tabId, before.chat, before.by, {
            at: before.at,
            from: before.from ?? null
          })
        } else {
          now.unshare(worktreeId, tabId)
        }
      }
    }
  })
}

/** Gives a shared tab to the room on screen: it leaves every other room. Undo shares it again. */
export function giveSharedTabToRoom(worktreeId: string, tabId: string): void {
  const view = currentChatRoomView(worktreeId)
  const owners = useChatTabOwners.getState()
  if (!view || !isSharedTab(workspaceOwners(owners.byWorkspace, worktreeId), tabId)) {
    return
  }
  owners.link(worktreeId, tabId, view.chat, 'user')
  toast.message(translate('fleet.chatRooms.shared.givenToast', 'Now only in this room'), {
    action: {
      label: undoLabel(),
      onClick: () => {
        const link = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[
          tabId
        ]
        if (link?.chat === view.chat) {
          useChatTabOwners.getState().share(worktreeId, tabId)
        }
      }
    }
  })
}
