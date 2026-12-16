import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDndContext, useDroppable } from '@dnd-kit/core'
import { SquareStack } from 'lucide-react'
import { isTabDragData } from '@/components/tab-group/drag/tab-drag-data'
import { useTranslate } from '@/i18n/use-translate'
import { useSharedStripFold } from './shared-strip-fold-store'
import type { RoomSharedStrip } from './use-room-shared-strip'
import type { RoomSharedSectionDropData } from './room-share-drop'
import './shared-tabs.css'

/**
 * Forca fork: the small icon a room pane's strip starts with. Shared tabs follow it. Click folds
 * the section to a count. Empty, it is a faint dashed box.
 */
export function RoomSharedHead({
  worktreeId,
  strip
}: {
  worktreeId: string
  strip: RoomSharedStrip
}): React.JSX.Element {
  const t = useTranslate()
  const toggle = useSharedStripFold((s) => s.toggle)
  const empty = strip.count === 0
  const data: RoomSharedSectionDropData = {
    kind: 'room-shared-section',
    worktreeId,
    groupId: strip.groupId
  }
  const { setNodeRef } = useDroppable({ id: `room-shared-section:${strip.groupId}`, data })
  const nodeRef = useRef<HTMLButtonElement | null>(null)
  const { active, over } = useDndContext()
  const dragged = active?.data.current
  // A room tab on the way in: the section brightens, and only the part under the pointer says so.
  const dragIn = isTabDragData(dragged) && !strip.sharedIds.has(dragged.unifiedTabId)
  const overData = over?.data.current
  const overSection =
    dragIn &&
    (over?.id === `room-shared-section:${strip.groupId}` ||
      (isTabDragData(overData) && strip.sharedIds.has(overData.unifiedTabId)))
  const title = empty
    ? t(
        'fleet.chatRooms.shared.emptyTitle',
        'Nothing shared yet. Right-click a tab and pick Share with all rooms.'
      )
    : strip.folded
      ? t('fleet.chatRooms.shared.showTitle', 'Shared with all rooms. Click to show them.')
      : t('fleet.chatRooms.shared.foldTitle', 'Shared with all rooms. Click to fold.')
  return (
    <button
      ref={(node) => {
        nodeRef.current = node
        setNodeRef(node)
      }}
      type="button"
      data-room-shared-head=""
      data-drag-active={dragIn ? '' : undefined}
      data-drop-over={overSection ? '' : undefined}
      data-empty={empty ? '' : undefined}
      data-folded={strip.folded && !empty ? '' : undefined}
      // Ends the section here when no shared tab follows it.
      data-section-end={empty || strip.folded ? '' : undefined}
      className="forca-shared-head"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      title={title}
      aria-label={title}
      aria-expanded={empty ? undefined : !strip.folded}
      disabled={empty}
      onClick={() => toggle(strip.groupId)}
    >
      <SquareStack className="size-3" aria-hidden />
      {strip.folded && !empty ? <span>{strip.count}</span> : null}
      {overSection ? (
        <DropHint anchor={nodeRef} label={t('fleet.chatRooms.shared.dropHint', 'Drop to share')} />
      ) : null}
    </button>
  )
}

/**
 * "Drop to share", just under the section icon. Drawn in the document body: the strip clips
 * anything below it, and the drag preview covers the icon itself while the pointer is on it.
 */
function DropHint({
  anchor,
  label
}: {
  anchor: React.RefObject<HTMLButtonElement | null>
  label: string
}): React.JSX.Element | null {
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null)
  useLayoutEffect(() => {
    const rect = anchor.current?.getBoundingClientRect()
    setPlace(rect ? { left: rect.left, top: rect.bottom + 4 } : null)
  }, [anchor])
  if (!place) {
    return null
  }
  return createPortal(
    <span
      className="forca-shared-drop-hint"
      data-room-shared-drop-hint=""
      aria-hidden
      style={{ left: place.left, top: place.top }}
    >
      {label}
    </span>,
    document.body
  )
}
