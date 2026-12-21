import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  clampRoomRatio,
  newChatRoomEntry,
  type ChatRoomData,
  type ChatRoomEntry,
  type ChatRoomPanes
} from './chat-room-model'
import type { ChatKey } from './tab-owner-model'
import { isBlankRoomEntry, parseChatRoomData, pruneChatRooms, withLastTab } from './chat-room-saved'

const STORAGE_KEY = 'forca.chatRooms.rooms.v1'

type ChatRoomState = ChatRoomData & {
  /** Window only: the workspace whose room shows the all-tabs view. */
  allTabsFor: string | null
  /** Window only: chats the person turned into a room or a chat, saved entry or not. */
  decided: Partial<Record<ChatKey, true>>
  setOn: (chat: ChatKey, on: boolean) => void
  setRatio: (chat: ChatKey, ratio: number) => void
  /** The room shows `tabId`; it replaces the last tab of its part (`samePart`). */
  setLastTab: (chat: ChatKey, tabId: string, samePart?: (id: string) => boolean) => void
  /** Hides the room's tabs (only its chat shows), or shows them. The chat stops floating. */
  setTabsHidden: (chat: ChatKey, hidden: boolean) => void
  /** The room's chat floats over its tabs, or goes back to its pane. Hidden tabs show again. */
  setFloating: (chat: ChatKey, on: boolean) => void
  /** ⌘J: hides the room's lower parts, or shows them. */
  setLowerHidden: (chat: ChatKey, hidden: boolean) => void
  setTreeOpen: (chat: ChatKey, open: boolean) => void
  /** The view the room started from: its top row, with the chat under it. */
  setRoot: (chat: ChatKey, tabId: string) => void
  setPanes: (worktreeId: string, panes: ChatRoomPanes) => void
  setAllTabsFor: (worktreeId: string | null) => void
  /** The chat was deleted, or its terminal closed: its entry goes. */
  forget: (chat: ChatKey) => void
  prune: (
    tabsOf: (worktreeId: string) => readonly { id: string }[] | undefined,
    workspaceOfTab: (tabId: string) => string | null
  ) => void
}

function sameRoomEntry(a: ChatRoomEntry, b: ChatRoomEntry): boolean {
  return (
    a.on === b.on &&
    a.ratio === b.ratio &&
    a.treeOpen === b.treeOpen &&
    a.rootTabId === b.rootTabId &&
    a.tabsHidden === b.tabsHidden &&
    a.floating === b.floating &&
    a.lowerHidden === b.lowerHidden &&
    a.lastTabs.length === b.lastTabs.length &&
    a.lastTabs.every((id, index) => id === b.lastTabs[index])
  )
}

// One entry per room and per workspace's panes, so windows saving at once keep each other's.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseChatRoomData,
  split: (path) => path.length <= 1,
  delayMs: 300
})

/**
 * Forca fork: one saved entry per room (rooms-simplify.md step 1): whether it is a room, its width,
 * its last tab per part, and whether its tabs are hidden or its chat floats. Kept in localStorage.
 */
export const useChatRooms = create<ChatRoomState>((set, get) => {
  const save = saved.save
  const updateRoom = (chat: ChatKey, change: (entry: ChatRoomEntry) => ChatRoomEntry): void => {
    const saved = get().rooms[chat]
    const current = saved ?? { ...newChatRoomEntry(), on: false }
    const next = change(current)
    const blank = isBlankRoomEntry(next)
    if (sameRoomEntry(next, current) && (saved ? !blank : blank)) {
      return
    }
    const rooms = { ...get().rooms }
    if (blank) {
      delete rooms[chat]
    } else {
      rooms[chat] = next
    }
    set({ rooms })
    save()
  }
  return {
    ...saved.load(),
    allTabsFor: null,
    decided: {},
    setOn: (chat, on) => {
      if (!get().decided[chat]) {
        set({ decided: { ...get().decided, [chat]: true } })
      }
      updateRoom(chat, (entry) => ({ ...entry, on }))
    },
    setRatio: (chat, ratio) =>
      updateRoom(chat, (entry) => ({ ...entry, ratio: clampRoomRatio(ratio) })),
    setLastTab: (chat, tabId, samePart) =>
      updateRoom(chat, (entry) => ({
        ...entry,
        lastTabs: withLastTab(entry.lastTabs, tabId, samePart)
      })),
    setTabsHidden: (chat, hidden) =>
      updateRoom(chat, ({ tabsHidden: _was, floating, ...entry }) =>
        hidden ? { ...entry, tabsHidden: true } : { ...entry, ...(floating ? { floating } : {}) }
      ),
    setFloating: (chat, on) =>
      updateRoom(chat, ({ floating: _was, tabsHidden, ...entry }) =>
        on ? { ...entry, floating: true } : { ...entry, ...(tabsHidden ? { tabsHidden } : {}) }
      ),
    setLowerHidden: (chat, hidden) =>
      updateRoom(chat, ({ lowerHidden: _was, ...entry }) =>
        hidden ? { ...entry, lowerHidden: true } : entry
      ),
    setRoot: (chat, tabId) => updateRoom(chat, (entry) => ({ ...entry, rootTabId: tabId })),
    setTreeOpen: (chat, open) => updateRoom(chat, (entry) => ({ ...entry, treeOpen: open })),
    setPanes: (worktreeId, panes) => {
      const current = get().panes[worktreeId]
      if (current?.left === panes.left && current.right === panes.right) {
        return
      }
      set({ panes: { ...get().panes, [worktreeId]: panes } })
      save()
    },
    setAllTabsFor: (worktreeId) => set({ allTabsFor: worktreeId }),
    forget: (chat) => {
      if (!get().rooms[chat]) {
        return
      }
      const rooms = { ...get().rooms }
      delete rooms[chat]
      set({ rooms })
      save()
    },
    prune: (tabsOf, workspaceOfTab) => {
      const rooms = pruneChatRooms(get().rooms, tabsOf, workspaceOfTab)
      if (rooms !== get().rooms) {
        set({ rooms })
        save()
      }
    }
  }
})

saved.connect(
  () => {
    const { rooms, panes } = useChatRooms.getState()
    return { rooms, panes }
  },
  (value) => useChatRooms.setState(value)
)
