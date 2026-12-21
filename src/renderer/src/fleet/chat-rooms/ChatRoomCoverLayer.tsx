import { useMemo } from 'react'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useChatRooms } from './chat-room-store'
import { useChatRoomView, useFoldedChatSide } from './use-chat-room-view'

/**
 * Overlay seam: while the chat on screen draws alone (its side folded because it shows no tabs, or
 * the room's tabs hidden), a zero-size stand-in carries the right pane's anchor, so pages and
 * terminals still in that pane (another room's) draw nowhere instead of over the chat.
 */
export function ChatRoomCoverLayer({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element | null {
  const view = useChatRoomView(worktreeId)
  const folded = useFoldedChatSide(worktreeId)
  // Hidden tabs take the right pane out of the layout, the same way.
  const hidden = useChatRooms((s) => !!view && s.rooms[view.chat]?.tabsHidden === true)
  const right = folded?.right ?? (hidden ? view?.right : undefined)
  return right ? <FoldedSideAnchor groupId={right} /> : null
}

function FoldedSideAnchor({ groupId }: { groupId: string }): React.JSX.Element {
  const style = useMemo<React.CSSProperties>(
    // In flow, not absolute: an absolute anchor must come before the overlays that use it.
    () => ({ anchorName: tabGroupBodyAnchorName(groupId), width: 0, height: 0, flex: 'none' }),
    [groupId]
  )
  return <div aria-hidden data-chat-room-folded={groupId} style={style} />
}
