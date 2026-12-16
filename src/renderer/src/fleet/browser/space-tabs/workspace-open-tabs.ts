import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatKeyForTab } from '../../chat-rooms/tab-owner-resolve'
import type { ChatKey, TabOwnerLink } from '../../chat-rooms/tab-owner-model'

type OpenTab = Pick<Tab, 'id' | 'entityId' | 'contentType'>

/**
 * The workspace's tabs that no other sidebar list shows, in tab strip order. Left out: chats
 * (Chats lists them), tabs a listed chat opened (they sit under that chat's row) and tabs pinned
 * as space tabs (Tabs lists them already). A tab whose chat is closed has no row to sit under, so
 * it stays in.
 *
 * `chatTerminalIds` are the terminal ids of the workspace's chat rows: a sidebar row's pane key
 * starts with the terminal's id.
 */
export function workspaceOpenTabs<T extends OpenTab>(
  tabs: readonly T[],
  chatTerminalIds: ReadonlySet<string>,
  owners: Readonly<Record<string, TabOwnerLink>>,
  pinnedTabIds: ReadonlySet<string>
): T[] {
  const isChat = (tab: OpenTab): boolean =>
    tab.contentType === 'agent-session' ||
    (tab.contentType === 'terminal' &&
      (chatTerminalIds.has(tab.entityId) || chatTerminalIds.has(tab.id)))
  const listedChats = new Set<ChatKey>()
  for (const tab of tabs) {
    const key = isChat(tab) ? chatKeyForTab(tab) : null
    if (key) {
      listedChats.add(key)
    }
  }
  return tabs.filter((tab) => {
    if (isChat(tab) || pinnedTabIds.has(tab.id)) {
      return false
    }
    const owner = owners[tab.id]
    return !owner || !listedChats.has(owner.chat)
  })
}
