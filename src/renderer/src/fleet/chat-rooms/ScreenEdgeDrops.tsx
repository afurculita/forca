import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { ScreenEdge } from './outside-split-model'
import { putBeside, rowPart } from './outside-splits'
import { roomRowDropProps, useRoomRowDrag } from './room-row-drag-store'
import { useScreens } from './screen-store'
import { useSplits } from './split-store'
import { useChatTabOwner } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'

const EDGES: readonly ScreenEdge[] = ['left', 'right', 'top', 'bottom']

const PLACE: Record<ScreenEdge, string> = {
  left: 'inset-y-0 start-0 w-14',
  right: 'inset-y-0 end-0 w-14',
  top: 'inset-x-14 top-0 h-12',
  bottom: 'inset-x-14 bottom-0 h-12'
}

/**
 * Overlay part (fleet/plans/simple-screens.md, "Outside rooms: a split"): while a sidebar row is
 * dragged, the edges of the whole screen light up. Dropping the row on one puts its thing (its
 * whole room, for a chat or a room's row) beside what the screen shows, on that side. A tab of
 * the room on screen only moves between that room's parts, so the edges stay dark for it.
 */
export function ScreenEdgeDrops({ worktreeId }: { worktreeId: string }): React.JSX.Element | null {
  const drag = useRoomRowDrag((s) => (s.drag?.worktreeId === worktreeId ? s.drag : null))
  const owner = useChatTabOwner(worktreeId, drag?.tabId ?? '')
  const room = useChatRoomView(worktreeId)
  const roomOnScreen = useRoomChatOnScreen(worktreeId, room?.chat ?? null)
  if (!drag || (roomOnScreen && (owner?.chat === roomOnScreen || drag.shared))) {
    return null
  }
  return (
    <>
      {EDGES.map((edge) => (
        <EdgeDrop key={edge} worktreeId={worktreeId} edge={edge} />
      ))}
    </>
  )
}

/** The room in the room panes while it is on screen, alone or as a part of the split. */
function useRoomChatOnScreen(worktreeId: string, chat: string | null): string | null {
  const screen = useScreens((s) => s.screens[worktreeId])
  const splitId = screen?.kind === 'split' ? screen.id : null
  const inSplit = useSplits((s) =>
    splitId && chat
      ? (s.byWorktree[worktreeId]
          ?.find((split) => split.id === splitId)
          ?.parts.some((part) => part.kind === 'room' && part.chat === chat) ?? false)
      : false
  )
  if (!chat) {
    return null
  }
  // Nothing saved yet: a room laid out is on screen.
  return !screen || (screen.kind === 'room' && screen.chat === chat) || inSplit ? chat : null
}

function EdgeDrop({
  worktreeId,
  edge
}: {
  worktreeId: string
  edge: ScreenEdge
}): React.JSX.Element {
  const t = useTranslate()
  const [over, setOver] = useState(false)
  const drop = roomRowDropProps(
    (dragged) => rowPart(worktreeId, dragged.tabId) !== null,
    (dragged) => {
      putBeside(worktreeId, dragged.tabId, edge)
    }
  )
  const labels: Record<ScreenEdge, string> = {
    left: t('fleet.splits.edge.left', 'Beside, on the left'),
    right: t('fleet.splits.edge.right', 'Beside, on the right'),
    top: t('fleet.splits.edge.top', 'Beside, above'),
    bottom: t('fleet.splits.edge.bottom', 'Beside, below')
  }
  return (
    <div
      data-screen-edge-drop={edge}
      data-drag-over={over ? '' : undefined}
      onDragEnter={() => setOver(true)}
      onDragLeave={() => setOver(false)}
      onDragOver={drop.onDragOver}
      onDrop={(event) => {
        setOver(false)
        drop.onDrop(event)
      }}
      className={cn(
        'absolute z-[60] grid place-items-center rounded-lg border-2 border-dashed text-xs',
        PLACE[edge],
        over
          ? 'border-primary bg-primary/25 text-foreground'
          : 'border-primary/50 bg-primary/10 text-muted-foreground'
      )}
    >
      <span
        className={cn(
          'pointer-events-none px-1 text-center',
          (edge === 'left' || edge === 'right') && '[writing-mode:vertical-rl]'
        )}
      >
        {labels[edge]}
      </span>
    </div>
  )
}
