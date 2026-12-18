import { useMemo } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { roomTabRows } from './room-tree-model'
import { workspaceOwners, type WorkspaceTabOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

export type RoomTreeRows = {
  /** One list of tab ids per pane, each in its tab row's order. */
  panes: string[][]
  /** Views the agent opened that the person has not looked at yet. */
  newIds: ReadonlySet<string>
}

/** An agent opened this tab and the person has not looked at it yet: it gets the blue dot. */
export function isNewAgentTab(owners: WorkspaceTabOwners, tab: Tab): boolean {
  return owners.links[tab.id]?.by === 'agent' && tab.lastFocusedAt === undefined
}

/**
 * The sidebar rows of a chat's views (fleet/plans/simple-screens.md, "Inside a room"): flat and in
 * the same order as the tab rows, one list per pane. No tree and no "N more".
 */
export function useRoomTreeRows(worktreeId: string, listed: readonly Tab[]): RoomTreeRows {
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const roomPanes = useChatRooms((s) => s.panes[worktreeId])
  // A string, so the selector's answer compares by value and only changes when the order does.
  const key = useAppStoreFields(['groupsByWorktree', 'layoutByWorktree'], (state) => {
    const right = roomPanes
      ? roomRightPanes(state.layoutByWorktree[worktreeId], roomPanes)
      : ([] as string[])
    return roomTabRows(
      listed.map((tab) => tab.id),
      state.groupsByWorktree[worktreeId] ?? [],
      right
    )
      .map((list) => list.join('\t'))
      .join('\n')
  })
  const panes = useMemo(() => (key ? key.split('\n').map((list) => list.split('\t')) : []), [key])
  const newIds = useMemo(
    () => new Set(listed.filter((tab) => isNewAgentTab(owners, tab)).map((tab) => tab.id)),
    [listed, owners]
  )
  return { panes, newIds }
}
