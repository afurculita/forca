import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { useChatTabForPane } from './ChatRoomTree'
import { ChatRoomTreeRow } from './ChatRoomTreeRow'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomRootTabId } from './use-room-root'

/**
 * Sidebar seam, placed right before a chat's row: when the chat's room started from a page, file
 * or terminal, that view's row comes first. Everything after it in the same box (the chat's row,
 * its room tree, its sub-agents) moves one step in, under it. Draws nothing otherwise.
 */
export function ChatRoomRootRow({
  worktreeId,
  paneKey
}: {
  worktreeId: string
  paneKey: string
}): React.JSX.Element | null {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const rootTabId = useRoomRootTabId(worktreeId, chat)
  const root = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    rootTabId ? (all[worktreeId] ?? []).find((tab) => tab.id === rootTabId) : undefined
  )
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const view = useChatRoomView(worktreeId)
  const onScreen = chatTab !== null && view?.chatTabId === chatTab.id
  const selected = useAppStoreFields(['activeWorktreeId', 'groupsByWorktree'], (state) =>
    onScreen && view && state.activeWorktreeId === worktreeId
      ? (state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
          ?.activeTabId ?? null) === rootTabId
      : false
  )
  if (!root || !chatTab || !chat) {
    return null
  }
  const show = (): void => {
    // A hidden view comes back when the person picks one.
    if (useChatRooms.getState().sideOnly[worktreeId] === 'chat') {
      useChatRooms.getState().setSideOnly(worktreeId, null)
    }
    selectChatRoomTab(worktreeId, chatTab.id, root.id)
  }
  return (
    <div data-chat-room-root={root.id} data-chat-room-root-of={chat} className="[&~*]:ms-3">
      <ChatRoomTreeRow
        tab={root}
        title={liveTabTitle(root, pages)}
        depth={0}
        foldedCount={0}
        isNew={false}
        selected={selected}
        room
        onSelect={show}
      />
    </div>
  )
}
