import { useFocusedAgentPaneKey } from '@/components/sidebar/workspace-card/activity/focused-agent-row-highlight'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useChatTabForPane } from './ChatRoomTree'
import { useChatSideView } from './use-chat-room-view'

/**
 * Whether the person is in this chat: its pane has focus, or it is the chat on the left of the
 * room layout (room or plain) while one of its own tabs has focus on the right.
 */
export function useIsChatOnScreen(worktreeId: string, paneKey: string): boolean {
  const focused = useFocusedAgentPaneKey(worktreeId)
  const active = useAppStoreKey('activeWorktreeId') === worktreeId
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const side = useChatSideView(worktreeId)
  return active && (focused === paneKey || (!!chatTab && side?.chatTabId === chatTab.id))
}
