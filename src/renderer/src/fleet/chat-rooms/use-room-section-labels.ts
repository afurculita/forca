import { useTranslate } from '@/i18n/use-translate'
import type { RoomTabSection } from './chat-room-model'

/** The names of a room's tab groups, as the tree and the all-tabs view show them. */
export function useRoomSectionLabels(): Record<RoomTabSection, string> {
  const t = useTranslate()
  return {
    pages: t('fleet.chatRooms.section.pages', 'Pages'),
    terminals: t('fleet.chatRooms.section.terminals', 'Terminals'),
    changes: t('fleet.chatRooms.section.changes', 'Changes'),
    files: t('fleet.chatRooms.section.files', 'Files')
  }
}
