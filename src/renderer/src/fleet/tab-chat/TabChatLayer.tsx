import { useTabChat } from './tab-chat-store'
import { TabChatWindow } from './TabChatWindow'
import { RoomFloatWindow } from './RoomFloatWindow'
import { useChatRoomView } from '../chat-rooms/use-chat-room-view'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { TerminalApprovalBars } from './TerminalApprovalBar'
import { RootAskBars } from './RootAskBars'
import { RoomMapLayer } from '../chat-rooms/RoomMap'
import { RoomPaneDropZones } from '../chat-rooms/RoomPaneDropZones'
import { PaneDropTargets } from '../no-tab-strip/PaneDropTargets'
import { ScreenEdgeDrops } from '../chat-rooms/ScreenEdgeDrops'

/**
 * Overlay seam: the floating tab chat over a pane of this workspace, while it is on screen. It
 * comes first among the workspace's overlays: a folded room chat's anchor sits in it, and a CSS
 * anchor must come before the panes placed on it.
 */
export function TabChatLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const open = useTabChat((s) => (s.open?.worktreeId === worktreeId ? s.open : null))
  const room = useChatRoomView(worktreeId)
  // Saved with the room (chat-room-store.ts), so a room comes back floating as it was left.
  const floating = useChatRooms((s) => (room ? s.rooms[room.chat]?.floating === true : false))
  if (!isVisible) {
    return null
  }
  return (
    <>
      {room && floating ? <RoomFloatWindow view={room} /> : null}
      {open && !(floating && room?.right === open.groupId) ? (
        <TabChatWindow key={open.groupId} pane={open} />
      ) : null}
      <TerminalApprovalBars worktreeId={worktreeId} />
      <RootAskBars worktreeId={worktreeId} />
      {/* The room's Map (room-tree step 7) rides on this overlay seam too. */}
      <RoomMapLayer worktreeId={worktreeId} />
      <RoomPaneDropZones worktreeId={worktreeId} />
      {/* No tab strip: sidebar rows drop into panes and onto their edges (no-tab-strip.md). */}
      <PaneDropTargets worktreeId={worktreeId} />
      {/* Outside splits: a row dropped on an edge of the screen goes beside (simple-screens.md). */}
      <ScreenEdgeDrops worktreeId={worktreeId} />
    </>
  )
}
