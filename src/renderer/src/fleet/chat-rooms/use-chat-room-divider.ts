import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { MAX_ROOM_RATIO, MIN_ROOM_RATIO, roomSplitPath } from './chat-room-model'
import { useChatRoomView } from './use-chat-room-view'

/**
 * What a fork divider says beyond upstream's: a tooltip, and for a room its 25–70% range. Other
 * dividers even out their splits on double-click (fleet/splits/use-split-divider.ts).
 */
export type ChatRoomDividerProps = {
  title: string
  'aria-valuemin'?: number
  'aria-valuemax'?: number
  onDoubleClick?: () => void
}

/**
 * Divider seam for TabGroupSplitNodeTree: the props a room's divider adds to upstream's, or
 * undefined for every other split.
 */
export function useChatRoomDivider(
  worktreeId: string,
  nodePath: string
): ChatRoomDividerProps | undefined {
  const t = useTranslate()
  const view = useChatRoomView(worktreeId)
  const isRoomSplit = useAppStoreKey('layoutByWorktree', (layoutByWorktree) =>
    view ? roomSplitPath(layoutByWorktree[worktreeId], view)?.path === nodePath : false
  )
  return useMemo(
    () =>
      isRoomSplit
        ? {
            title: t('fleet.chatRooms.room.dividerHint', 'Drag to resize. Double-click to reset.'),
            'aria-valuemin': Math.round(MIN_ROOM_RATIO * 100),
            'aria-valuemax': Math.round(MAX_ROOM_RATIO * 100)
          }
        : undefined,
    [isRoomSplit, t]
  )
}
