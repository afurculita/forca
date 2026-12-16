import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { translate } from '@/i18n/i18n'
import { currentChatRoomView } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'

/** "+" in a room: a new page or terminal in its right pane (or split `groupId`), as its own. */
export function newChatRoomTab(
  worktreeId: string,
  kind: 'browser' | 'terminal',
  groupId?: string
): void {
  const view = currentChatRoomView(worktreeId)
  if (!view) {
    return
  }
  const pane = groupId ?? view.right
  useChatRooms.getState().setAllTabsFor(null)
  if (kind === 'terminal') {
    void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, pane)
    return
  }
  void useAppStore
    .getState()
    .openNewBrowserTabInActiveWorkspace(pane)
    .catch((error: unknown) => {
      toast.error(
        error instanceof Error
          ? error.message
          : translate('fleet.chatRooms.newPageFailed', 'Could not open a new page')
      )
    })
}
