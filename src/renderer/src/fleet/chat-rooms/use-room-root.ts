import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useChatRooms } from './chat-room-store'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * The view a room started from, while the room's chat owns it and it is open; null otherwise.
 * fleet/plans/room-tree.md, step 6: such a room's top row is that view, not the chat.
 */
export function useRoomRootTabId(worktreeId: string, chat: ChatKey | null): string | null {
  const rootTabId = useChatRooms((s) =>
    chat && s.rooms[chat]?.on === true ? (s.rooms[chat]?.rootTabId ?? null) : null
  )
  const owned = useChatTabOwners((s) =>
    rootTabId && chat
      ? workspaceOwners(s.byWorkspace, worktreeId).links[rootTabId]?.chat === chat
      : false
  )
  const open = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    rootTabId ? (all[worktreeId] ?? []).some((tab) => tab.id === rootTabId) : false
  )
  return owned && open ? rootTabId : null
}
