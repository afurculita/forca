import { useMemo } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { chatSideTabIds, type ChatRoomPanes } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { roomRootPane, validRoomRoot } from './room-root-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * The page, file or terminal a room started from, while the room is on, its chat owns that view
 * and it is open; null otherwise. Such a room's top row is that view, not the chat, and the view
 * sits on the left (rooms-simplify.md, step 6b).
 */
export function useRoomRootTabId(worktreeId: string, chat: ChatKey | null): string | null {
  const data = useChatRooms((s) => (chat ? s.rooms[chat] : undefined))
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  return useAppStoreFields(['unifiedTabsByWorktree'], (state) =>
    chat && data
      ? validRoomRoot({
          data: { rooms: { [chat]: data } },
          chat,
          links,
          tabs: state.unifiedTabsByWorktree[worktreeId] ?? []
        })
      : null
  )
}

/** A page room on screen: the pane that draws its parent, and the right-side panes left out. */
export type RoomRootSide = { pane: string; hide: readonly string[] }

/**
 * The room on screen, when its parent is a page, file or terminal in its root pane: that pane, and
 * the right-side panes it leaves out: all of them while its tabs are hidden (⌘\), else the right
 * pane while it holds nothing of the room's. Null for a chat room, or before the parent got there.
 */
export function useRoomRootSide(
  worktreeId: string,
  view: (ChatRoomPanes & { chat: ChatKey }) | null
): RoomRootSide | null {
  const chat = view?.chat ?? null
  const rootTabId = useRoomRootTabId(worktreeId, chat)
  const tabsHidden = useChatRooms((s) => (chat ? s.rooms[chat]?.tabsHidden === true : false))
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const left = view?.left
  const right = view?.right
  // Joined, so the answer compares by value: "pane\0hidden\0hidden…".
  const key = useAppStoreFields(
    ['layoutByWorktree', 'groupsByWorktree', 'unifiedTabsByWorktree'],
    (state) => {
      if (!rootTabId || !chat || !left || !right) {
        return ''
      }
      const panes = { left, right }
      const layout = state.layoutByWorktree[worktreeId]
      const rootGroup = state.unifiedTabsByWorktree[worktreeId]?.find(
        (tab) => tab.id === rootTabId
      )?.groupId
      const pane = roomRootPane(layout, panes, rootGroup)
      if (!pane) {
        return ''
      }
      const order =
        state.groupsByWorktree[worktreeId]?.find((group) => group.id === right)?.tabOrder ?? []
      const rightEmpty =
        chatSideTabIds({ order, links: owners.links, shared: owners.shared, chat }).length === 0
      const hide = tabsHidden
        ? roomRightPanes(layout, panes).filter((id) => id !== pane)
        : rightEmpty
          ? [right]
          : []
      return [pane, ...hide].join('\0')
    }
  )
  return useMemo(() => {
    if (!key) {
      return null
    }
    const [pane = '', ...hide] = key.split('\0')
    return { pane, hide }
  }, [key])
}
