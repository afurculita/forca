import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

/** One sidebar row that stands for a tab: a chat row (by its pane key) or a view row (by tab id). */
export type SidebarTabRow = { chatPane: string } | { tabId: string }

/** The tab a chat row's pane key names: its agent session, else its terminal. */
export function chatTabForPane(tabs: readonly Tab[], paneKey: string): Tab | null {
  const tabId = paneKey.split(':')[0] ?? ''
  const sessionId = chatPaneKeySessionId(paneKey)
  return (
    tabs.find((tab) =>
      sessionId !== null
        ? tab.contentType === 'agent-session' && tab.entityId === sessionId
        : tab.id === tabId || (tab.contentType === 'terminal' && tab.entityId === tabId)
    ) ?? null
  )
}

/**
 * The workspace's tab ids in the order its sidebar rows show them. Rows of other workspaces (the
 * space lists their chats too) and rows whose tab is gone are skipped; a tab shows once.
 */
export function sidebarTabOrder(rows: readonly SidebarTabRow[], tabs: readonly Tab[]): string[] {
  const ids = new Set(tabs.map((tab) => tab.id))
  const order: string[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    const id = 'tabId' in row ? row.tabId : (chatTabForPane(tabs, row.chatPane)?.id ?? null)
    if (id !== null && ids.has(id) && !seen.has(id)) {
      seen.add(id)
      order.push(id)
    }
  }
  return order
}

/** Chat rows, room tree rows and Tabs list rows, as their markup names them. */
const ROW_SELECTOR =
  '[data-forca-space-chat], [data-chat-room-tree-row], [data-forca-workspace-open-tab]'

/**
 * The rows the left sidebar draws now, top to bottom. Folded sections draw no rows, so their tabs
 * are skipped, as the eye skips them. Empty while the sidebar is closed.
 */
export function readSidebarTabRows(root: ParentNode = document): SidebarTabRow[] {
  const sidebar = root.querySelector('[data-forca-space-sidebar]')
  if (!sidebar) {
    return []
  }
  const rows = Array.from(sidebar.querySelectorAll<HTMLElement>(ROW_SELECTOR))
  return rows.flatMap((row): SidebarTabRow[] => {
    const chat = row.dataset.forcaSpaceChat
    if (chat) {
      return [{ chatPane: chat }]
    }
    const tabId = row.dataset.chatRoomTreeRow ?? row.dataset.forcaWorkspaceOpenTab
    return tabId ? [{ tabId }] : []
  })
}
