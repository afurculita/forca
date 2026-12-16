import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useChatRoomDivider, type ChatRoomDividerProps } from '../chat-rooms/use-chat-room-divider'
import { evenOutSplits } from './split-actions'

/**
 * Forca fork: divider seam for TabGroupSplitNodeTree. A chat room's divider keeps its own props
 * (its double-click resets the room). Every other divider evens out the splits on both its sides
 * on double-click (fleet/plans/split-layouts.md).
 */
export function useSplitDivider(worktreeId: string, nodePath: string): ChatRoomDividerProps {
  const t = useTranslate()
  const room = useChatRoomDivider(worktreeId, nodePath)
  return useMemo(
    () =>
      room ?? {
        title: t('fleet.splits.dividerHint', 'Drag to resize. Double-click to even out.'),
        onDoubleClick: () => evenOutSplits(worktreeId, nodePath)
      },
    [nodePath, room, t, worktreeId]
  )
}
