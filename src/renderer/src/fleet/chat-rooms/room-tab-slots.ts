import { createContext, useContext, useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { isNewAgentTab } from './use-room-tree-rows'
import './room-tabs.css'

/** A strip slot in a room's right-side pane: the room tab it holds and whether it is new. */
export type RoomTabSlot = { tabId: string; isNew: boolean }

/** Strip slot ids (visible ids) of the room tabs in the strip drawn below. */
export const RoomTabSlotsContext = createContext<ReadonlyMap<string, RoomTabSlot> | null>(null)

/**
 * Forca fork: the slots of a room pane's tab row, so each tab can carry its room tab id and the
 * blue "new, an agent opened it" dot, like its sidebar row (fleet/plans/simple-screens.md). Null
 * outside a room's right-side pane.
 */
export function useRoomTabSlots(
  worktreeId: string,
  inRoomPane: boolean,
  items: readonly { id: string; unifiedTabId: string }[]
): ReadonlyMap<string, RoomTabSlot> | null {
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  return useMemo(() => {
    if (!inRoomPane) {
      return null
    }
    const byId = new Map((tabs ?? []).map((tab) => [tab.id, tab]))
    return new Map(
      items.map((item) => {
        const tab = byId.get(item.unifiedTabId)
        return [item.id, { tabId: item.unifiedTabId, isNew: !!tab && isNewAgentTab(owners, tab) }]
      })
    )
  }, [inRoomPane, items, owners, tabs])
}

/** The room tab a strip slot holds, or undefined outside a room pane. */
export function useRoomTabSlot(slotId: string): RoomTabSlot | undefined {
  return useContext(RoomTabSlotsContext)?.get(slotId)
}
