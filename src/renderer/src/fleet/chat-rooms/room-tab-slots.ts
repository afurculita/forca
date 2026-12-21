import { createContext, useContext, useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useRoomTabAiTitles } from '../tab-titles/use-room-tab-ai-titles'
import { liveTabTitle } from './chat-chips-model'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { isNewAgentTab } from './use-room-tree-rows'
import { useChatSideView, useRoomRightPanes } from './use-chat-room-view'
import {
  roomSlotTabs,
  roomTabSlotMap,
  type RoomTabSlot,
  type SlotItem
} from './room-tab-slots-model'
import './room-tabs.css'

/** Strip slot ids (visible ids) of the room tabs in the strip drawn below. */
export const RoomTabSlotsContext = createContext<ReadonlyMap<string, RoomTabSlot> | null>(null)

/**
 * Forca fork: the slots of a room pane's tab row, so each tab can carry its room tab id, the blue
 * "new, an agent opened it" dot, the ⧉ mark of a shared tab and the name its sidebar row shows
 * (fleet/plans/simple-screens.md, FOR-461). Null outside the right-side panes of the room on screen.
 */
export function useRoomTabSlots(
  worktreeId: string,
  groupId: string,
  items: readonly SlotItem[]
): ReadonlyMap<string, RoomTabSlot> | null {
  const view = useChatSideView(worktreeId)
  const rightPanes = useRoomRightPanes(worktreeId, view)
  const inRoomPane = view?.room === true && rightPanes.includes(groupId)
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (all) => all[worktreeId])
  const roomTabs = useMemo(
    () => (inRoomPane ? roomSlotTabs(items, tabs) : []),
    [inRoomPane, items, tabs]
  )
  // The same names the sidebar rows ask for (ChatRoomTree.tsx), so a tab and its row match.
  const names = useRoomTabAiTitles(worktreeId, roomTabs, pages, (tab) => liveTabTitle(tab, pages))
  return useMemo(() => {
    if (!inRoomPane) {
      return null
    }
    return roomTabSlotMap(
      items,
      roomTabs,
      (tab) => isNewAgentTab(owners, tab),
      names,
      owners.shared
    )
  }, [inRoomPane, items, names, owners, roomTabs])
}

/** The room tab a strip slot holds, or undefined outside a room pane. */
export function useRoomTabSlot(slotId: string): RoomTabSlot | undefined {
  return useContext(RoomTabSlotsContext)?.get(slotId)
}

/**
 * Forca fork: the name a room tab shows instead of its own label: the short AI name its sidebar
 * row shows. Undefined outside a room pane or when the row shows the tab's own title.
 */
export function useRoomTabName(slotId: string): string | undefined {
  return useContext(RoomTabSlotsContext)?.get(slotId)?.name
}
