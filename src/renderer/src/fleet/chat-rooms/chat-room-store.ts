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
import { isBlankRoomEntry, parseChatRoomData, pruneChatRooms } from './chat-room-saved'

const STORAGE_KEY = 'forca.chatRooms.rooms.v1'

/** Which side of a room shows alone: the chat, or the view on the right. */
export type RoomSideOnly = 'chat' | 'view'

type ChatRoomState = ChatRoomData & {
  /** Window only: the workspace whose room shows the all-tabs view. */
  allTabsFor: string | null
  /** Window only: the workspace whose room shows its Map (room-tree step 7). */
  mapFor: string | null
  setMapFor: (worktreeId: string | null) => void
  /** Window only: chats the person turned into a room or a chat, saved entry or not. */
  decided: Partial<Record<ChatKey, true>>
  /** Window only: workspaces whose room fills the window, its other panes out of sight. */
  filled: Partial<Record<string, true>>
  setFilled: (worktreeId: string, on: boolean) => void
  /**
   * Window only: workspaces whose room shows one side alone: the chat (its view hidden) or the
   * view (filling the room's space). fleet/plans/room-tree.md, step 4.
   */
  sideOnly: Partial<Record<string, RoomSideOnly>>
  setSideOnly: (worktreeId: string, side: RoomSideOnly | null) => void
  setOn: (chat: ChatKey, on: boolean) => void
  setRatio: (chat: ChatKey, ratio: number) => void
  setLastTab: (chat: ChatKey, tabId: string) => void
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

// One entry per room and per workspace's panes, so windows saving at once keep each other's.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseChatRoomData,
  split: (path) => path.length <= 1,
  delayMs: 300
})

/** Forca fork: which chats are rooms, each room's width and last tab, kept in localStorage. */
export const useChatRooms = create<ChatRoomState>((set, get) => {
  const save = saved.save
  const updateRoom = (chat: ChatKey, change: (entry: ChatRoomEntry) => ChatRoomEntry): void => {
    const saved = get().rooms[chat]
    const current = saved ?? { ...newChatRoomEntry(), on: false }
    const next = change(current)
    const blank = isBlankRoomEntry(next)
    if (
      next.on === current.on &&
      next.ratio === current.ratio &&
      next.lastTabId === current.lastTabId &&
      next.treeOpen === current.treeOpen &&
      next.rootTabId === current.rootTabId &&
      (saved ? !blank : blank)
    ) {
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
    mapFor: null,
    setMapFor: (worktreeId) => set({ mapFor: worktreeId }),
    decided: {},
    filled: {},
    sideOnly: {},
    setSideOnly: (worktreeId, side) => {
      if ((get().sideOnly[worktreeId] ?? null) === side) {
        return
      }
      const sideOnly = { ...get().sideOnly }
      if (side) {
        sideOnly[worktreeId] = side
      } else {
        delete sideOnly[worktreeId]
      }
      set({ sideOnly })
    },
    setFilled: (worktreeId, on) => {
      if (!!get().filled[worktreeId] === on) {
        return
      }
      const filled = { ...get().filled }
      if (on) {
        filled[worktreeId] = true
      } else {
        delete filled[worktreeId]
      }
      set({ filled })
    },
    setOn: (chat, on) => {
      if (!get().decided[chat]) {
        set({ decided: { ...get().decided, [chat]: true } })
      }
      updateRoom(chat, (entry) => ({ ...entry, on }))
    },
    setRatio: (chat, ratio) =>
      updateRoom(chat, (entry) => ({ ...entry, ratio: clampRoomRatio(ratio) })),
    setLastTab: (chat, tabId) => updateRoom(chat, (entry) => ({ ...entry, lastTabId: tabId })),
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

export function useIsChatRoom(chat: ChatKey | null): boolean {
  return useChatRooms((s) => chat !== null && s.rooms[chat]?.on === true)
}
