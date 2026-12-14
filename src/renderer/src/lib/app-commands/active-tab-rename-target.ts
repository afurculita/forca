import type { AppState } from '@/store/types'
// Forca fork: the chat.retitle shortcut entry, re-exported so app-command-handlers stays under its line limit.
export { chatRetitleCommand } from '../../fleet/chat-naming/retitle-command'

export function resolveActiveTabRenameTarget(
  activeWorktreeId: string | null,
  store: Pick<AppState, 'activeTabId' | 'activeTabType' | 'getActiveTab'>
): string | null {
  if (store.activeTabType === 'terminal') {
    return store.activeTabId
  }
  if (store.activeTabType !== 'agent-session' || !activeWorktreeId) {
    return null
  }
  const activeTab = store.getActiveTab(activeWorktreeId)
  return activeTab?.contentType === 'agent-session' ? activeTab.id : null
}
