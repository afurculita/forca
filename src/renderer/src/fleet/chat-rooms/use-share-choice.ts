import { useAppStoreKey } from '@/store/use-app-store-keys'
import { isChatRoomOn } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { isChatTab } from './room-move-model'
import { shareMenuChoice, type ShareMenuChoice } from './shared-tabs-model'
import { canHaveChatOwner, chatKeyForTab } from './tab-owner-resolve'
import { useIsSharedTab } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'

/** The rooms open as chat tabs in a workspace. */
export function useRoomCount(worktreeId: string): number {
  const rooms = useChatRooms((s) => s.rooms)
  return useAppStoreKey(
    'unifiedTabsByWorktree',
    (byWorktree) =>
      (byWorktree[worktreeId] ?? []).filter((tab) => {
        const chat = chatKeyForTab(tab)
        return chat !== null && isChatRoomOn({ rooms }, chat)
      }).length
  )
}

/**
 * Forca fork: what a tab's menu (sidebar row or tab row) offers for sharing: "Share with all
 * rooms" for any tab, a room's or one from Tabs; "Give to this room" for a shared one.
 */
export function useShareMenuChoice(worktreeId: string, tabId: string): ShareMenuChoice {
  const shared = useIsSharedTab(worktreeId, tabId)
  const roomOnScreen = useChatRoomView(worktreeId) !== null
  const roomCount = useRoomCount(worktreeId)
  const rooms = useChatRooms((s) => s.rooms)
  const isChat = useAppStoreKey('unifiedTabsByWorktree', (all) => {
    const tab = all[worktreeId]?.find((entry) => entry.id === tabId)
    return !tab || !canHaveChatOwner(tab) || isChatTab(tab, { rooms })
  })
  return shareMenuChoice({ shared, isChat, roomCount, roomOnScreen })
}
