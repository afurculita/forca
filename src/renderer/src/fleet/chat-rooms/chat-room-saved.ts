import { isChatKey } from './tab-owner-model'
import {
  DEFAULT_ROOM_RATIO,
  clampRoomRatio,
  type ChatRoomData,
  type ChatRoomEntry
} from './chat-room-model'

/** The tab the room showed last among `ids` (one part's tabs), or null. */
export function lastTabAmong(
  entry: Pick<ChatRoomEntry, 'lastTabs'> | undefined,
  ids: readonly string[]
): string | null {
  return entry?.lastTabs.find((id) => ids.includes(id)) ?? null
}

/** How many parts' last tabs a room keeps. */
const MAX_LAST_TABS = 8

/**
 * The room's last tabs once `tabId` is shown: it comes first, and the tab it replaces in the same
 * part (`samePart`) goes.
 */
export function withLastTab(
  lastTabs: readonly string[],
  tabId: string,
  samePart: (id: string) => boolean = () => false
): string[] {
  return [tabId, ...lastTabs.filter((id) => id !== tabId && !samePart(id))].slice(0, MAX_LAST_TABS)
}

/** Room off with nothing to remember: such a chat has no saved entry. */
export function isBlankRoomEntry(entry: ChatRoomEntry): boolean {
  return (
    !entry.on &&
    entry.ratio === DEFAULT_ROOM_RATIO &&
    entry.lastTabs.length === 0 &&
    entry.treeOpen &&
    !entry.tabsHidden &&
    !entry.floating &&
    !entry.lowerHidden &&
    !entry.rootTabId
  )
}

/**
 * Rooms with a closed tab left out of every room's last tabs and parent. Returns the same object
 * when no room had it.
 */
export function roomsWithoutTab(
  rooms: ChatRoomData['rooms'],
  tabId: string
): ChatRoomData['rooms'] {
  let next: ChatRoomData['rooms'] | null = null
  for (const [chat, entry] of Object.entries(rooms)) {
    if (
      !entry ||
      !isChatKey(chat) ||
      (!entry.lastTabs.includes(tabId) && entry.rootTabId !== tabId)
    ) {
      continue
    }
    const { rootTabId, ...rest } = entry
    const kept: ChatRoomEntry = {
      ...rest,
      lastTabs: entry.lastTabs.filter((id) => id !== tabId),
      ...(rootTabId && rootTabId !== tabId ? { rootTabId } : {})
    }
    next ??= { ...rooms }
    if (isBlankRoomEntry(kept)) {
      delete next[chat]
    } else {
      next[chat] = kept
    }
  }
  return next ?? rooms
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

/** A room's last tab per part. An older entry kept one, `lastTabId`: it is read once as the first. */
function parseLastTabs(entry: Record<string, unknown>): string[] {
  if (Array.isArray(entry.lastTabs)) {
    return entry.lastTabs.filter((id): id is string => typeof id === 'string' && id.length > 0)
  }
  return typeof entry.lastTabId === 'string' && entry.lastTabId ? [entry.lastTabId] : []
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
      lastTabs: parseLastTabs(entry),
      treeOpen: entry.treeOpen !== false,
      ...(entry.tabsHidden === true ? { tabsHidden: true as const } : {}),
      ...(entry.floating === true ? { floating: true as const } : {}),
      ...(entry.lowerHidden === true ? { lowerHidden: true as const } : {}),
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
