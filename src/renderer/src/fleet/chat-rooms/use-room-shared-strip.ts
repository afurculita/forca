import { createContext, useContext, useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { isChatRoomOn } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useSharedSectionFolded } from './shared-strip-fold-store'
import { workspaceOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { useChatSideTabIds, useChatSideView, useRoomRightPanes } from './use-chat-room-view'

/** The shared section of a room's right pane, as its strip draws it. */
export type RoomSharedStrip = {
  groupId: string
  /** Shared tabs in this pane, folded or not. */
  count: number
  folded: boolean
  /** Rooms open in the workspace, for "Shared with all 3 rooms". */
  roomCount: number
  /** Unified ids of the shared tabs in this pane. */
  sharedIds: ReadonlySet<string>
}

/** The rooms open as chat tabs in a workspace. */
export function useRoomCount(worktreeId: string): number {
  const rooms = useChatRooms((s) => s.rooms)
  return useAppStoreKey(
    'unifiedTabsByWorktree',
    (byWorktree) =>
      (byWorktree[worktreeId] ?? []).filter((tab) => {
        const chat = chatKeyForTab(tab)
        return chat !== null && isChatRoomOn({ rooms }, chat)
      }).length
  )
}

/**
 * Forca fork: the shared section a pane's strip starts with. Null outside the right-side panes of
 * the room on screen, so plain chats, the chat pane and every other strip stay as they were.
 */
export function useRoomSharedStrip(worktreeId: string, groupId: string): RoomSharedStrip | null {
  const view = useChatSideView(worktreeId)
  const rightPanes = useRoomRightPanes(worktreeId, view)
  const isRight = view?.room === true && rightPanes.includes(groupId)
  const shown = useChatSideTabIds(worktreeId, isRight ? view : null, groupId)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  const folded = useSharedSectionFolded(groupId)
  const roomCount = useRoomCount(worktreeId)
  return useMemo(() => {
    if (!isRight) {
      return null
    }
    const sharedIds = new Set(shown.filter((id) => Object.hasOwn(shared, id)))
    return { groupId, count: sharedIds.size, folded, roomCount, sharedIds }
  }, [folded, groupId, isRight, roomCount, shared, shown])
}

/** Where a strip slot sits in the shared section: inside it, or last (the divider follows). */
export type RoomSharedSlot = 'mid' | 'end'

/** Strip slot ids (visible ids) of the shared tabs in the strip drawn below. */
export const RoomSharedSlotsContext = createContext<ReadonlyMap<string, RoomSharedSlot> | null>(
  null
)

/** The shared tabs' slots, in strip order: the last one ends the section. */
export function roomSharedSlots(slotIds: readonly string[]): ReadonlyMap<string, RoomSharedSlot> {
  return new Map(slotIds.map((id, index) => [id, index === slotIds.length - 1 ? 'end' : 'mid']))
}

/** The section place of a strip slot that holds a shared tab; undefined for every other slot. */
export function useRoomSharedSlot(slotId: string): RoomSharedSlot | undefined {
  return useContext(RoomSharedSlotsContext)?.get(slotId)
}
