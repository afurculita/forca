import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  clampRoomRatio,
  newChatRoomEntry,
  parseChatRoomData,
  type ChatRoomData,
  type ChatRoomEntry,
  type ChatRoomPanes
} from './chat-room-model'
import type { ChatKey } from './tab-owner-model'

const STORAGE_KEY = 'forca.chatRooms.rooms.v1'

type ChatRoomState = ChatRoomData & {
  /** Window only: the workspace whose room shows the all-tabs view. */
  allTabsFor: string | null
  setOn: (chat: ChatKey, on: boolean) => void
  setRatio: (chat: ChatKey, ratio: number) => void
  setLastTab: (chat: ChatKey, tabId: string) => void
  setTreeOpen: (chat: ChatKey, open: boolean) => void
  setPanes: (worktreeId: string, panes: ChatRoomPanes) => void
  setAllTabsFor: (worktreeId: string | null) => void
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
    const current = get().rooms[chat] ?? { ...newChatRoomEntry(), on: false }
    const next = change(current)
    if (
      next.on === current.on &&
      next.ratio === current.ratio &&
      next.lastTabId === current.lastTabId &&
      next.treeOpen === current.treeOpen &&
      get().rooms[chat]
    ) {
      return
    }
    set({ rooms: { ...get().rooms, [chat]: next } })
    save()
  }
  return {
    ...saved.load(),
    allTabsFor: null,
    setOn: (chat, on) => updateRoom(chat, (entry) => ({ ...entry, on })),
    setRatio: (chat, ratio) =>
      updateRoom(chat, (entry) => ({ ...entry, ratio: clampRoomRatio(ratio) })),
    setLastTab: (chat, tabId) => updateRoom(chat, (entry) => ({ ...entry, lastTabId: tabId })),
    setTreeOpen: (chat, open) => updateRoom(chat, (entry) => ({ ...entry, treeOpen: open })),
    setPanes: (worktreeId, panes) => {
      const current = get().panes[worktreeId]
      if (current?.left === panes.left && current.right === panes.right) {
        return
      }
      set({ panes: { ...get().panes, [worktreeId]: panes } })
      save()
    },
    setAllTabsFor: (worktreeId) => set({ allTabsFor: worktreeId })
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
