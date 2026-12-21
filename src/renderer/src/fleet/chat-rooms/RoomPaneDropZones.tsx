import { useMemo, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useChatRooms } from './chat-room-store'
import { roomRowDropProps, useRoomRowDrag } from './room-row-drag-store'
import { moveViewToPane, paneTakesView, useShownRoomRightPanes } from './room-panes'
import { useChatTabOwner } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'

const EDGE = 8

/**
 * Overlay part (LOCAL-313): while a room's sidebar row is dragged, each other pane on the room's
 * right side shows "Move here". Dropping the row there moves that view into the pane, as dragging
 * a strip tab onto a pane did. Pages draw in their own web views, which swallow drags; these
 * targets sit on top of them only while a drag is on.
 */
export function RoomPaneDropZones({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element | null {
  const drag = useRoomRowDrag((s) => (s.drag?.worktreeId === worktreeId ? s.drag : null))
  const panes = useShownRoomRightPanes(worktreeId)
  const groups = useAppStoreKey('groupsByWorktree', (all) => all[worktreeId])
  const tab = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    drag ? all[worktreeId]?.find((entry) => entry.id === drag.tabId) : undefined
  )
  // The two kinds never mix (simple-screens.md): only the room's own tabs (and shared ones) move
  // between its parts. Anything else goes beside, as a split (ScreenEdgeDrops).
  const owner = useChatTabOwner(worktreeId, drag?.tabId ?? '')
  const room = useChatRoomView(worktreeId)
  const tabsHidden = useChatRooms((s) => !!room && s.rooms[room.chat]?.tabsHidden === true)
  const roomsOwn = !!drag && (drag.shared || (!!room && owner?.chat === room.chat))
  if (!drag || !tab || !roomsOwn || tabsHidden || panes.length < 2) {
    return null
  }
  const dropPanes = panes.filter((id) => id !== tab.groupId && paneTakesView(groups ?? [], id, tab))
  return (
    <>
      {dropPanes.map((groupId) => (
        <DropZone key={groupId} worktreeId={worktreeId} groupId={groupId} />
      ))}
    </>
  )
}

function DropZone({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element {
  const t = useTranslate()
  const [over, setOver] = useState(false)
  const style = useMemo((): React.CSSProperties => {
    const anchor = tabGroupBodyAnchorName(groupId)
    return {
      position: 'absolute',
      top: `calc(anchor(${anchor} top) + ${EDGE}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${EDGE}px)`,
      left: `calc(anchor(${anchor} left) + ${EDGE}px)`,
      right: `calc(anchor(${anchor} right) + ${EDGE}px)`,
      zIndex: 55
    }
  }, [groupId])
  const drop = roomRowDropProps(
    () => true,
    (dragged) => moveViewToPane(worktreeId, dragged.tabId, groupId)
  )
  return (
    <div
      data-room-pane-drop={groupId}
      data-drag-over={over ? '' : undefined}
      style={style}
      onDragEnter={() => setOver(true)}
      onDragLeave={() => setOver(false)}
      onDragOver={drop.onDragOver}
      onDrop={(event) => {
        setOver(false)
        drop.onDrop(event)
      }}
      className={cn(
        'grid place-items-center rounded-lg border-2 border-dashed text-sm backdrop-blur-[1px]',
        over
          ? 'border-primary bg-primary/15 text-foreground'
          : 'border-primary/50 bg-background/50 text-muted-foreground'
      )}
    >
      <span className="pointer-events-none">{t('fleet.chatRooms.pane.dropHere', 'Move here')}</span>
    </div>
  )
}
