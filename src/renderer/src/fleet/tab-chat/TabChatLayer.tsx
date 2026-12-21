import { useTabChat } from './tab-chat-store'
import { TabChatWindow } from './TabChatWindow'
import { RoomFloatWindow } from './RoomFloatWindow'
import { useChatRoomView } from '../chat-rooms/use-chat-room-view'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { useRoomRootSide } from '../chat-rooms/use-room-root'
import { useDrawnPaneIds } from '../chat-rooms/use-drawn-panes'
import { TerminalApprovalBars } from './TerminalApprovalBar'
import { RootAskBars } from './RootAskBars'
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
  return isVisible ? <TabChatLayerShown worktreeId={worktreeId} /> : null
}

function TabChatLayerShown({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  const open = useTabChat((s) => (s.open?.worktreeId === worktreeId ? s.open : null))
  const room = useChatRoomView(worktreeId)
  // Saved with the room (chat-room-store.ts), so a room comes back floating as it was left. A page
  // room's chat always floats, over its parent on the left (rooms-simplify.md step 6b).
  const rootSide = useRoomRootSide(worktreeId, room)
  const saved = useChatRooms((s) => (room ? s.rooms[room.chat]?.floating === true : false))
  const floating = saved || rootSide !== null
  // Overlays draw only over drawn panes: one over a pane not drawn would fall to the top left.
  const drawn = useDrawnPaneIds(worktreeId)
  const floatsOver = room ? (rootSide?.pane ?? room.right) : null
  return (
    <>
      {room && floating && floatsOver && drawn.has(floatsOver) ? (
        <RoomFloatWindow view={room} rootPane={rootSide?.pane ?? null} />
      ) : null}
      {open && !(floating && (room?.right === open.groupId || rootSide?.pane === open.groupId)) ? (
        <TabChatWindow key={open.groupId} pane={open} />
      ) : null}
      <TerminalApprovalBars worktreeId={worktreeId} />
      <RootAskBars worktreeId={worktreeId} drawn={drawn} />
      <RoomPaneDropZones worktreeId={worktreeId} />
      {/* No tab strip: sidebar rows drop into panes and onto their edges (no-tab-strip.md). */}
      <PaneDropTargets worktreeId={worktreeId} />
      {/* Outside splits: a row dropped on an edge of the screen goes beside (simple-screens.md). */}
      <ScreenEdgeDrops worktreeId={worktreeId} />
    </>
  )
}
