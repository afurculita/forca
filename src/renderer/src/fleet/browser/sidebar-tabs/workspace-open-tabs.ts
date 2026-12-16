import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatKeyForTab } from '../../chat-rooms/tab-owner-resolve'
import type { ChatKey, TabOwnerLink } from '../../chat-rooms/tab-owner-model'

type OpenTab = Pick<Tab, 'id' | 'entityId' | 'contentType'>

/** The workspace's shared tabs, and which chats are rooms (each room lists them in its Shared group). */
export type SharedInRooms = { ids: ReadonlySet<string>; isRoom: (chat: ChatKey) => boolean }

const NO_SHARED: SharedInRooms = { ids: new Set(), isRoom: () => false }

/**
 * The workspace's tabs that no other sidebar list shows, in tab strip order. Left out: chats
 * (Chats lists them), tabs a listed chat opened (they sit under that chat's row), and shared tabs
 * while a room is listed (they sit in its Shared group). A tab whose chat is closed has no row to sit under, so
 * it stays in.
 *
 * `chatTerminalIds` are the terminal ids of the workspace's chat rows: a sidebar row's pane key
 * starts with the terminal's id.
 */
export function workspaceOpenTabs<T extends OpenTab>(
  tabs: readonly T[],
  chatTerminalIds: ReadonlySet<string>,
  owners: Readonly<Record<string, TabOwnerLink>>,
  shared: SharedInRooms = NO_SHARED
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
  const roomListed = [...listedChats].some(shared.isRoom)
  return tabs.filter((tab) => {
    if (isChat(tab) || (roomListed && shared.ids.has(tab.id))) {
      return false
    }
    const owner = owners[tab.id]
    return !owner || !listedChats.has(owner.chat)
  })
}
