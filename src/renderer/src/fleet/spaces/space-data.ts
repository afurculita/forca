import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useShallow } from '@/store/shallow'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import type { Worktree } from '../../../../shared/worktree/types'
import { dockOrder, isWaitingForYou, showsInToday, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'

export type SpaceInfo = { id: SpaceId; name: string; color: string }

export type SpaceRows = ReadonlyMap<SpaceId, readonly DashboardAgentRow[]>

const EMPTY_WORKTREES: readonly Worktree[] = []

/** The project's workspaces that are not archived. */
export function spaceWorktrees(state: AppState, space: SpaceId): readonly Worktree[] {
  const worktrees = selectWorktreesByRepo(state)[space] ?? EMPTY_WORKTREES
  return worktrees.filter((worktree) => !worktree.isArchived)
}

/** The space a workspace belongs to: its project. */
export function spaceOfWorktree(state: AppState, worktreeId: string | null): SpaceId | null {
  if (!worktreeId) {
    return null
  }
  for (const [space, worktrees] of Object.entries(selectWorktreesByRepo(state))) {
    if (worktrees.some((worktree) => worktree.id === worktreeId)) {
      return space
    }
  }
  return null
}

/** Every space, in the order the projects are listed. */
export function spaceIds(state: AppState): SpaceId[] {
  return state.repos.map((repo) => repo.id)
}

/** The space on screen: the one picked, else the active workspace's project, else the first. */
export function shownSpace(state: AppState, picked: SpaceId | null): SpaceId | null {
  const ids = spaceIds(state)
  if (picked && ids.includes(picked)) {
    return picked
  }
  return spaceOfWorktree(state, state.activeWorktreeId) ?? ids[0] ?? null
}

/** The chats (top-level agent rows, no subagents) of every space. */
export function spaceRows(state: AppState): Map<SpaceId, DashboardAgentRow[]> {
  return readSpaceRows(state.agentStatusByPaneKey.projection, selectWorktreesByRepo(state))
}

function readSpaceRows(
  projection: AppState['agentStatusByPaneKey']['projection'],
  worktreesByRepo: AppState['worktreesByRepo']
): Map<SpaceId, DashboardAgentRow[]> {
  const rows = new Map<SpaceId, DashboardAgentRow[]>()
  for (const [space, worktrees] of Object.entries(worktreesByRepo)) {
    const chats = worktrees.flatMap((worktree) =>
      projection
        .list(worktree.id)
        .filter((row) => row.rowSource !== 'subagent' && (row.lineage?.depth ?? 0) === 0)
    )
    rows.set(space, chats)
  }
  return rows
}

export function countWaiting(rows: readonly DashboardAgentRow[] | undefined): number {
  return (rows ?? []).filter((row) => isWaitingForYou(row.state)).length
}

export function hasWorking(rows: readonly DashboardAgentRow[] | undefined): boolean {
  return (rows ?? []).some((row) => row.state === 'working')
}

/** The dock as it stands now, for ⌘1–9 and the swipe. */
export function currentDock(state: AppState): SpaceId[] {
  const spaces = useSpaces.getState()
  const rows = spaceRows(state)
  const live = new Set([...rows].filter(([, chats]) => hasWorking(chats)).map(([id]) => id))
  return dockOrder({
    spaces: spaceIds(state),
    docked: spaces.docked,
    live,
    current: shownSpace(state, spaces.current)
  })
}

/** Today's chats: newest first, without chats finished longer ago than the setting. */
export function todayRows(
  rows: readonly DashboardAgentRow[],
  now: number,
  finishedAfterMs: number
): DashboardAgentRow[] {
  return rows
    .filter((row) =>
      showsInToday({ state: row.state, finishedAt: lastEnteredDoneAt(row) }, now, finishedAfterMs)
    )
    .sort((a, b) => b.startedAt - a.startedAt)
}

// --- hooks ---

/** Every space's chats; follows agent status changes. */
export function useSpaceRows(): SpaceRows {
  const projection = useAppStore((state) => state.agentStatusByPaneKey.projection)
  const worktreesByRepo = useAppStore((state) => selectWorktreesByRepo(state))
  const subscribe = useCallback(
    (listener: () => void) => projection.subscribeChanges(() => listener()),
    [projection]
  )
  const cursor = useSyncExternalStore(subscribe, () => projection.changeCursor())
  // The cursor moves when any agent's status changes; the projection itself stays the same object.
  return useMemo(
    () => (cursor >= 0 ? readSpaceRows(projection, worktreesByRepo) : new Map()),
    [projection, worktreesByRepo, cursor]
  )
}

export function useSpaceList(): SpaceInfo[] {
  const repos = useAppStore((state) => state.repos)
  return useMemo(
    () => repos.map((repo) => ({ id: repo.id, name: repo.displayName, color: repo.badgeColor })),
    [repos]
  )
}

export function useShownSpace(): SpaceId | null {
  const picked = useSpaces((state) => state.current)
  return useAppStore((state) => shownSpace(state, picked))
}

export function useDock(rows: SpaceRows): SpaceId[] {
  const docked = useSpaces((state) => state.docked)
  const current = useShownSpace()
  const ids = useAppStore(useShallow(spaceIds))
  return useMemo(() => {
    const live = new Set([...rows].filter(([, chats]) => hasWorking(chats)).map(([id]) => id))
    return dockOrder({ spaces: ids, docked, live, current })
  }, [rows, docked, current, ids])
}
