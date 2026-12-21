import { useChatTabForPane } from './ChatRoomTree'
import { useSidebarModel } from './use-sidebar-model'

/**
 * Whether a chat is on screen now: its tab is drawn, alone, as a room's chat or as a part of a
 * split. The chat row's highlight reads the sidebar model, the same one highlight as every other row.
 */
export function useIsChatOnScreen(worktreeId: string, paneKey: string): boolean {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const chats = useSidebarModel(worktreeId).chats
  return chats.some((chat) => chat.chatTabId === chatTab?.id && chat.on)
}
