import { toast } from 'sonner'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'

/**
 * Forca fork: a chat closed while tabs it opened are still open. Offers to close them too, so
 * they are not left behind; kept, they list under Tabs ("Open in …", later "Left open").
 */
export function offerToCloseChatTabs(
  worktreeId: string,
  chatTab: Pick<Tab, 'customLabel' | 'generatedLabel' | 'label'>,
  tabIds: readonly string[]
): void {
  if (tabIds.length === 0) {
    return
  }
  const name = chatTab.customLabel || chatTab.generatedLabel || chatTab.label || 'The chat'
  const count = tabIds.length === 1 ? '1 tab' : `${tabIds.length} tabs`
  toast(`"${name}" left ${count} open`, {
    description: 'Kept tabs list in the sidebar under Tabs.',
    duration: 10_000,
    action: {
      label: tabIds.length === 1 ? 'Close it' : 'Close them',
      onClick: () => {
        for (const tabId of tabIds) {
          closeChipTab(worktreeId, tabId)
        }
      }
    }
  })
}
