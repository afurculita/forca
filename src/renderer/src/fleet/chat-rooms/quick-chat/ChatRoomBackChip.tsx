import { ArrowLeft } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { ChatRoomView } from '../chat-room-model'
import { goBackFromQuickChat } from './quick-chat-launch'
import { isTabOnScreen } from './quick-chat-model'
import { useQuickChat } from './quick-chat-store'

/**
 * Room header: "← Fix tab routing" while a room started from the quick prompt has somewhere to go
 * back to and that place is out of sight. It goes once used, or once that chat or tab closes.
 */
export function ChatRoomBackChip({ view }: { view: ChatRoomView }): React.JSX.Element | null {
  const t = useTranslate()
  const from = useQuickChat((s) => s.cameFrom[view.chat])
  // Open but out of sight: a chat still in view beside the room needs no way back.
  const stillOpen = useAppStore(
    (state) =>
      !!from &&
      from.tabId !== view.chatTabId &&
      (state.unifiedTabsByWorktree[from.worktreeId] ?? []).some((tab) => tab.id === from.tabId) &&
      !isTabOnScreen(state, from)
  )
  if (!from || !stillOpen) {
    return null
  }
  return (
    <Button
      type="button"
      // Not "pane-title": that variant is an 18px icon button and hides the name.
      variant="ghost"
      size="xs"
      data-chat-room-back={from.tabId}
      aria-label={t('fleet.quickChat.backTo', 'Back to {{title}}', { title: from.title })}
      onClick={(event) => {
        event.stopPropagation()
        goBackFromQuickChat(view.chat, view.chatTabId)
      }}
      className="h-5 max-w-48 min-w-0 gap-1 px-1.5 text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft aria-hidden className="size-3 shrink-0" />
      <span className="truncate">{from.title}</span>
    </Button>
  )
}
