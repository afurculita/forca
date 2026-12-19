import { useChatTabForPane } from './ChatRoomTree'
import { useOnScreenTabIds } from './use-on-screen-tabs'

/**
 * Whether a chat is on screen now: its tab is drawn, alone, as a room's chat or as a part of a
 * split. The chat row's highlight reads this, the same one highlight as every other row.
 */
export function useIsChatOnScreen(worktreeId: string, paneKey: string): boolean {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  return useOnScreenTabIds(worktreeId).has(chatTab?.id ?? '')
}
