import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useChatTabForPane } from './ChatRoomTree'
import { roomRowDragProps, roomRowDropProps, useRoomRowDrag } from './room-row-drag-store'
import { besideOnAltClick } from './outside-splits'
import {
  canMoveTabIntoChat,
  canMoveTabOutOfRoom,
  moveTabIntoChat,
  moveTabOutOfRoom
} from './room-move'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'

// Forca fork (FOR-450, fleet/plans/simple-screens.md "Moving things into and out of a room"):
// a sidebar row dropped on a chat's row joins that chat's room; a room's row dropped on the Tabs
// list leaves its room and is the person's. Dropping on the screen never changes the owner.

const DROP_RING = 'rounded-md outline-1 outline-ring/60 outline-dashed'

/** A chat's sidebar row, taking rows dropped on it into the chat's room. */
export function ChatRowMoveInDrop({
  worktreeId,
  paneKey,
  children
}: {
  worktreeId: string
  paneKey: string
  children: React.ReactNode
}): React.JSX.Element {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const drag = useRoomRowDrag((s) => (s.drag?.worktreeId === worktreeId ? s.drag : null))
  // Only for the ring: the drop itself checks everything when it happens.
  const ownedHere = useChatTabOwners((s) =>
    drag ? workspaceOwners(s.byWorkspace, worktreeId).links[drag.tabId]?.chat === chat : false
  )
  const offered = Boolean(chat && drag && drag.tabId !== chatTab?.id && !ownedHere)
  const drop = roomRowDropProps(
    (dragged) =>
      chat !== null &&
      dragged.worktreeId === worktreeId &&
      canMoveTabIntoChat(worktreeId, dragged.tabId, chat),
    (dragged) => {
      if (chat) {
        moveTabIntoChat(worktreeId, dragged.tabId, chat)
      }
    }
  )
  // The chat's row drags onto an edge of the screen to put its room beside (outside splits),
  // and ⌥-click on it does the same.
  const rowDrag = chatTab
    ? roomRowDragProps({ worktreeId, tabId: chatTab.id, shared: false })
    : null
  return (
    <div
      data-room-move-in={chat ?? undefined}
      data-drag-active={offered ? '' : undefined}
      className={cn(offered && DROP_RING)}
      {...rowDrag}
      {...drop}
      onClickCapture={
        chatTab ? (event) => besideOnAltClick(event, worktreeId, chatTab.id) : undefined
      }
    >
      {children}
    </div>
  )
}

/** The Tabs list, taking a room's rows dropped on it out of their room. */
export function TabsMoveOutDrop({
  worktreeId,
  children
}: {
  worktreeId: string | null
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const drag = useRoomRowDrag((s) =>
    worktreeId && s.drag?.worktreeId === worktreeId ? s.drag : null
  )
  const inRoom = useChatTabOwners((s) => {
    if (!drag || !worktreeId) {
      return false
    }
    const owners = workspaceOwners(s.byWorkspace, worktreeId)
    return Boolean(owners.links[drag.tabId]) || isSharedTab(owners, drag.tabId)
  })
  const drop = roomRowDropProps(
    (dragged) =>
      dragged.worktreeId === worktreeId && canMoveTabOutOfRoom(dragged.worktreeId, dragged.tabId),
    (dragged) => moveTabOutOfRoom(dragged.worktreeId, dragged.tabId)
  )
  return (
    <div
      data-room-move-out-drop={inRoom ? '' : undefined}
      className={cn(inRoom && DROP_RING)}
      {...drop}
    >
      {inRoom ? (
        <div className="px-2.5 py-1 text-[11.5px] text-muted-foreground">
          {t('fleet.chatRooms.move.dropOut', 'Drop here to take it out of its room')}
        </div>
      ) : null}
      {children}
    </div>
  )
}
