import { Sparkles } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import { tabChatTabIn, toggleTabChatFor } from './tab-chat-actions'
import { useTabChat } from './tab-chat-store'
import { tabChatKind } from './tab-context-read'

/**
 * Strip-actions seam: ✦ Ask opens the floating tab chat over this pane's tab. Draws nothing when
 * the active tab is one the chat does not cover (a chat, a room, settings…) or a web page, whose
 * button is in its address bar.
 */
export function TabChatStripButton({
  worktreeId,
  groupId
}: {
  worktreeId: string
  groupId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const tabId = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) => {
    const tab = tabChatTabIn(state, { worktreeId, groupId })
    // Web pages have ✦ Ask inside their address bar instead.
    return tab !== null && tabChatKind(tab) !== 'page' ? tab.id : null
  })
  const covered = tabId !== null
  // Open only when the chat belongs to the tab on screen here, not to the pane.
  const open = useTabChat((s) => tabId !== null && s.open?.tabId === tabId)
  const enabled = useTabChat((s) => s.enabled)
  if (!covered || !enabled) {
    return null
  }
  const label = t('fleet.tabChat.open', 'Ask about this tab (⌥Space)')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-tab-chat-button=""
          aria-label={label}
          aria-pressed={open}
          onClick={() => toggleTabChatFor({ worktreeId, groupId })}
          className={cn(
            'flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
            open && 'bg-accent text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <Sparkles aria-hidden className="size-3.5" />
          {t('fleet.tabChat.ask', 'Ask')}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
