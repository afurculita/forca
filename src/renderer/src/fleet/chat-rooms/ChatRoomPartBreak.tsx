import { useTranslate } from '@/i18n/use-translate'
import { ROOM_ROW_INDENT } from './ChatRoomTreeRow'

/**
 * Forca fork (FOR-464): the break above a part's rows under a chat. When a room's right side is
 * cut into parts, the rows group by part. A tiny muted "Part 2" sits on the line, so the rows below
 * still read as the same chat, just shown in another part of its screen.
 */
export function ChatRoomPartBreak({ part }: { part: number }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-chat-room-part-break={part}
      className="flex items-center gap-1.5 pe-1 pt-0.5 pb-0.5 text-[10px] leading-none text-muted-foreground/70 select-none"
      style={{ paddingInlineStart: ROOM_ROW_INDENT }}
      title={t(
        'fleet.chatRooms.tree.partHint',
        "These show in part {{part}} of this chat's screen",
        {
          part
        }
      )}
    >
      <span>{t('fleet.chatRooms.tree.part', 'Part {{part}}', { part })}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border/60" />
    </div>
  )
}
