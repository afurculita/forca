import { PanelRight } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { ChatRoomNewButtons } from './ChatRoomNewButtons'
import type { ChatRoomView } from './chat-room-model'

/**
 * A room's right side before it has any tabs: it says so and offers a page or a terminal, instead
 * of folding away and leaving the chat alone at full width.
 */
export function ChatRoomEmptySide({ view }: { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <PanelRight aria-hidden className="size-5 text-muted-foreground" />
      <div className="text-sm font-medium">
        {t('fleet.chatRooms.empty.title', 'Nothing open yet')}
      </div>
      <div className="max-w-64 text-xs text-muted-foreground">
        {t(
          'fleet.chatRooms.empty.body',
          'Pages, terminals and files this chat opens show up here.'
        )}
      </div>
      <ChatRoomNewButtons view={view} />
    </div>
  )
}
