import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { MAX_ROOM_RATIO, MIN_ROOM_RATIO, roomSplitPath } from './chat-room-model'
import { useChatRoomView } from './use-chat-room-view'

/** What a room's divider says beyond upstream's: a tooltip, and the room's 25–70% range. */
export type ChatRoomDividerProps = {
  title: string
  'aria-valuemin': number
  'aria-valuemax': number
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
  const isRoomSplit = useAppStore((state) =>
    view ? roomSplitPath(state.layoutByWorktree[worktreeId], view)?.path === nodePath : false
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
