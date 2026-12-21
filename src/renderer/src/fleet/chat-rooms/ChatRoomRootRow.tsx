import { useAppStoreKey } from '@/store/use-app-store-keys'
import { liveTabTitle } from './chat-chips-model'
import { ChatRoomTreeRow } from './ChatRoomTreeRow'
import { showTab } from './room-show'
import { useSidebarChat } from './use-sidebar-model'

/**
 * Sidebar seam, placed right before a chat's row: when the chat's room started from a page, file
 * or terminal, that view's row comes first (the sidebar model's root row). Everything after it in
 * the same box (the chat's row, its room tree, its sub-agents) moves one step in, under it. Draws
 * nothing otherwise.
 */
export function ChatRoomRootRow({
  worktreeId,
  paneKey
}: {
  worktreeId: string
  paneKey: string
}): React.JSX.Element | null {
  const entry = useSidebarChat(worktreeId, paneKey)
  const rootTabId = entry?.root?.tabId
  const root = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    rootTabId ? (all[worktreeId] ?? []).find((tab) => tab.id === rootTabId) : undefined
  )
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  if (!root || !entry) {
    return null
  }
  return (
    <div data-chat-room-root={root.id} data-chat-room-root-of={entry.chat} className="[&~*]:ms-3">
      <ChatRoomTreeRow
        tab={root}
        title={liveTabTitle(root, pages)}
        isNew={false}
        selected={entry.root?.on === true}
        room
        chatTabId={entry.chatTabId}
        onSelect={() => {
          showTab(worktreeId, root.id)
        }}
      />
    </div>
  )
}
