import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useChatRooms } from './chat-room-store'
import type { ChatRoomView } from './chat-room-model'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView, useFoldedChatSide } from './use-chat-room-view'
import { ChatRoomAllTabs } from './ChatRoomAllTabs'

/**
 * Overlay seam: the all-tabs view over a room's right pane (placed by its CSS anchor, like
 * upstream's browser overlays). While the room's side is folded, a zero-size stand-in carries the
 * right pane's anchor, so pages and terminals still in that pane draw nowhere instead of over the chat.
 */
export function ChatRoomCoverLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const view = useChatRoomView(worktreeId)
  const folded = useFoldedChatSide(worktreeId)
  if (folded) {
    return <FoldedSideAnchor groupId={folded.right} />
  }
  return isVisible && view ? <ChatRoomCover view={view} /> : null
}

function FoldedSideAnchor({ groupId }: { groupId: string }): React.JSX.Element {
  const style = useMemo<React.CSSProperties>(
    // In flow, not absolute: an absolute anchor must come before the overlays that use it.
    () => ({ anchorName: tabGroupBodyAnchorName(groupId), width: 0, height: 0, flex: 'none' }),
    [groupId]
  )
  return <div aria-hidden data-chat-room-folded={groupId} style={style} />
}

function ChatRoomCover({ view }: { view: ChatRoomView }): React.JSX.Element | null {
  const owned = useChatOpenTabIds(view.worktreeId, view.chat)
  const live = useAppStore((state) => {
    const tabs = state.unifiedTabsByWorktree[view.worktreeId] ?? []
    return owned.filter((id) => tabs.some((tab) => tab.id === id)).join('\0')
  })
  const liveIds = useMemo(() => (live ? live.split('\0') : []), [live])
  const activeRight = useAppStore(
    (state) =>
      state.groupsByWorktree[view.worktreeId]?.find((group) => group.id === view.right)
        ?.activeTabId ?? null
  )
  const allTabs = useChatRooms((s) => s.allTabsFor === view.worktreeId)
  const anchor = tabGroupBodyAnchorName(view.right)
  const style = useMemo<React.CSSProperties>(
    () => ({
      position: 'absolute',
      positionAnchor: anchor,
      top: `anchor(${anchor} top)`,
      left: `anchor(${anchor} left)`,
      width: `anchor-size(${anchor} width)`,
      height: `anchor-size(${anchor} height)`,
      zIndex: 30
    }),
    [anchor]
  )
  if (!allTabs || liveIds.length === 0) {
    return null
  }
  return (
    <div
      data-chat-room-cover="all-tabs"
      className="flex flex-col overflow-hidden bg-background"
      style={style}
    >
      <ChatRoomAllTabs view={view} tabIds={liveIds} activeTabId={activeRight} />
    </div>
  )
}
