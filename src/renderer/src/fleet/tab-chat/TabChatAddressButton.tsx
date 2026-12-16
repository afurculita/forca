import { Sparkles } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { toggleTabChatFor } from './tab-chat-actions'
import { useTabChat } from './tab-chat-store'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

/**
 * Address-bar seam: ✦ Ask sits inside the URL field of a web page and opens the floating chat over
 * that page. Pages get it here instead of in the tab strip.
 */
export function TabChatAddressButton({
  worktreeId,
  browserTabId
}: {
  worktreeId: string
  browserTabId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const findTab = (state: Pick<AppState, 'unifiedTabsByWorktree'>): Tab | undefined =>
    (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (tab) => tab.contentType === 'browser' && tab.entityId === browserTabId
    )
  const tabId = useAppStoreFields(['unifiedTabsByWorktree'], (state) => findTab(state)?.id ?? null)
  const groupId = useAppStoreFields(
    ['unifiedTabsByWorktree'],
    (state) => findTab(state)?.groupId ?? null
  )
  // Open only when the chat belongs to this page's tab, not to the pane.
  const open = useTabChat((s) => tabId !== null && s.open?.tabId === tabId)
  const enabled = useTabChat((s) => s.enabled)
  if (!groupId || !enabled) {
    return null
  }
  const label = t('fleet.tabChat.openPage', 'Ask about this page (⌥Space)')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant="muted-field-icon"
          data-tab-chat-button=""
          aria-label={label}
          aria-pressed={open}
          onClick={() => toggleTabChatFor({ worktreeId, groupId })}
        >
          <Sparkles aria-hidden className="size-3.5" />
          {t('fleet.tabChat.ask', 'Ask')}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
