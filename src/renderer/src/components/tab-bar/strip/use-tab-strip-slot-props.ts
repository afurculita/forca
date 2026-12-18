import { cn } from '@/lib/class-names'
import { useTabDragActive } from '../../tab-group/drag/tab-drag-context'
import { TAB_CONTAINER_WIDTH_CLASSES, TAB_RENAME_WIDTH_CLASSES } from './tab-width-rules'
// Forca fork: a room pane's shared tabs draw as one section (fleet/chat-rooms/shared-tabs.css).
import { useRoomSharedSlot, type RoomSharedSlot } from '@/fleet/chat-rooms/use-room-shared-strip'
// Forca fork: a room tab's id and its agent "new" dot (fleet/chat-rooms/room-tabs.css).
import { useRoomTabSlot } from '@/fleet/chat-rooms/room-tab-slots'

type TabStripSlotProps = {
  className: string
  'data-tab-strip-slot': string
  'data-active-tab-dock': '' | undefined
  'data-room-shared': RoomSharedSlot | undefined
  'data-room-tab': string | undefined
  'data-room-new': '' | undefined
}

/** Dock the active slot at viewport edges except during drag, when overlapping rects would corrupt drop targets. */
export function useTabStripSlotProps(tabId: string, isActive: boolean): TabStripSlotProps {
  const isTabDragActive = useTabDragActive()
  const docks = isActive && !isTabDragActive
  const roomShared = useRoomSharedSlot(tabId)
  const roomTab = useRoomTabSlot(tabId)
  return {
    // Docking styles live in main.css, scoped to an enabled strip scroller.
    className: cn(
      'flex h-full items-center',
      TAB_CONTAINER_WIDTH_CLASSES,
      TAB_RENAME_WIDTH_CLASSES
    ),
    'data-tab-strip-slot': tabId,
    'data-active-tab-dock': docks ? '' : undefined,
    'data-room-shared': roomShared,
    'data-room-tab': roomTab?.tabId,
    'data-room-new': roomTab?.isNew ? '' : undefined
  }
}
