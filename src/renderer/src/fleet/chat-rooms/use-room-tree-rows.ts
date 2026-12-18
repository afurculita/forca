import { useCallback, useMemo, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { tabAgentState } from './chat-room-status'
import { useChatRooms } from './chat-room-store'
import { foldRoomTree, roomTree, type RoomTreeRow } from './room-tree-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** How many of the newest views stay visible at each open level (fleet/plans/room-tree.md). */
const NEWEST_SIBLINGS = 2

export type RoomTreeRows = {
  rows: RoomTreeRow[]
  /** Views the agent opened that the person has not looked at yet. */
  newIds: ReadonlySet<string>
  /** Shows every view of a level folded into "N more". */
  openLevel: (level: string) => void
}

/**
 * The sidebar rows of a chat's views, folded around the views on screen: the one selected (or,
 * when the room is not on screen, the last view it showed) and each pane's own view. Running
 * terminals and new views always show.
 */
export function useRoomTreeRows(
  worktreeId: string,
  chat: ChatKey,
  listed: readonly Tab[],
  selected: string | null
): RoomTreeRows {
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const lastTabId = useChatRooms((s) => s.rooms[chat]?.lastTabId ?? null)
  // A string, so the selector's answer compares by value and only changes when the set does.
  const runningKey = useAppStoreKey('agentStatusByPaneKey', (statuses) =>
    listed
      .filter((tab) => tab.contentType === 'terminal' && tabAgentState(statuses, tab) === 'working')
      .map((tab) => tab.id)
      .join('\n')
  )
  // The view each pane shows: on screen, so never folded away (a room's bottom pane, a split).
  const paneViewsKey = useAppStoreKey('groupsByWorktree', (groups) =>
    (groups[worktreeId] ?? [])
      .map((group) => group.activeTabId)
      .filter((id): id is string => !!id)
      .join('\n')
  )
  const [openLevels, setOpenLevels] = useState<ReadonlySet<string>>(() => new Set())
  const newIds = useMemo(
    () =>
      new Set(
        listed
          .filter((tab) => owners.links[tab.id]?.by === 'agent' && tab.lastFocusedAt === undefined)
          .map((tab) => tab.id)
      ),
    [listed, owners]
  )
  const tree = useMemo(
    () => roomTree(owners, chat, new Set(listed.map((tab) => tab.id))),
    [owners, chat, listed]
  )
  const shown = selected ?? lastTabId
  const rows = useMemo(
    () =>
      foldRoomTree(tree, {
        onScreen: [
          ...new Set([...(shown ? [shown] : []), ...paneViewsKey.split('\n').filter(Boolean)])
        ],
        keep: new Set([...newIds, ...runningKey.split('\n').filter(Boolean)]),
        newest: NEWEST_SIBLINGS,
        openLevels
      }),
    [tree, shown, paneViewsKey, newIds, runningKey, openLevels]
  )
  const openLevel = useCallback(
    (level: string) => setOpenLevels((current) => new Set([...current, level])),
    []
  )
  return { rows, newIds, openLevel }
}
