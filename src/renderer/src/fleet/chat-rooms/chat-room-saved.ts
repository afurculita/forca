import { isChatKey } from './tab-owner-model'
import {
  DEFAULT_ROOM_RATIO,
  clampRoomRatio,
  type ChatRoomData,
  type ChatRoomEntry
} from './chat-room-model'

/** Room off with nothing to remember: such a chat has no saved entry. */
export function isBlankRoomEntry(entry: ChatRoomEntry): boolean {
  return (
    !entry.on && entry.ratio === DEFAULT_ROOM_RATIO && entry.lastTabId === null && entry.treeOpen
  )
}

/**
 * Saved rooms with terminal chats that are gone left out. A terminal chat's entry learns its
 * workspace when its tab is seen; it goes once that workspace's tabs are loaded without it. A
 * workspace another window holds is not loaded here, so its rooms stay. Native chats stay: a closed
 * chat can open again; deleting one drops its entry. Returns the same object when nothing changes.
 */
export function pruneChatRooms(
  rooms: ChatRoomData['rooms'],
  tabsOf: (worktreeId: string) => readonly { id: string }[] | undefined,
  workspaceOfTab: (tabId: string) => string | null
): ChatRoomData['rooms'] {
  let next: ChatRoomData['rooms'] | null = null
  for (const [chat, entry] of Object.entries(rooms)) {
    if (!entry || !isChatKey(chat) || !chat.startsWith('tab:')) {
      continue
    }
    const tabId = chat.slice('tab:'.length)
    if (entry.worktreeId) {
      const tabs = tabsOf(entry.worktreeId)
      if (tabs && !tabs.some((tab) => tab.id === tabId)) {
        next ??= { ...rooms }
        delete next[chat]
      }
      continue
    }
    const worktreeId = workspaceOfTab(tabId)
    if (worktreeId) {
      next ??= { ...rooms }
      next[chat] = { ...entry, worktreeId }
    }
  }
  return next ?? rooms
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

/** Reads saved rooms, dropping anything broken instead of failing. */
export function parseChatRoomData(raw: unknown): ChatRoomData {
  const record = asRecord(raw)
  const rooms: ChatRoomData['rooms'] = {}
  for (const [chat, value] of Object.entries(asRecord(record?.rooms) ?? {})) {
    const entry = asRecord(value)
    if (!isChatKey(chat) || !entry) {
      continue
    }
    rooms[chat] = {
      on: entry.on === true,
      ratio: clampRoomRatio(typeof entry.ratio === 'number' ? entry.ratio : DEFAULT_ROOM_RATIO),
      lastTabId: typeof entry.lastTabId === 'string' ? entry.lastTabId : null,
      treeOpen: entry.treeOpen !== false,
      ...(typeof entry.worktreeId === 'string' ? { worktreeId: entry.worktreeId } : {}),
      ...(typeof entry.rootTabId === 'string' ? { rootTabId: entry.rootTabId } : {})
    }
  }
  const panes: ChatRoomData['panes'] = {}
  for (const [worktreeId, value] of Object.entries(asRecord(record?.panes) ?? {})) {
    const entry = asRecord(value)
    if (entry && typeof entry.left === 'string' && typeof entry.right === 'string') {
      panes[worktreeId] = { left: entry.left, right: entry.right }
    }
  }
  return { rooms, panes }
}
