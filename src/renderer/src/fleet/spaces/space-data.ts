import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useShallow } from '@/store/shallow'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import type { RepoIcon } from '../../../../shared/repository/appearance/repo-icon'
import { buildSpaceCatalog, type SpaceCatalog, type SpaceWorkspace } from './space-workspaces'
import {
  dockedSpaces,
  isWaitingForYou,
  showsInToday,
  type SpaceId,
  type SpacesSaved
} from './spaces-model'
import { useSpaces } from './spaces-store'
import { dockSpaces, groupSpaces, type NavSection, type SpaceStatus } from './space-nav-model'

/** A space as the sidebar draws it: the project's icon when it has one, else its colour and letter. */
export type SpaceInfo = { id: SpaceId; name: string; color: string; icon: RepoIcon | null }

export type SpaceRows = ReadonlyMap<SpaceId, readonly DashboardAgentRow[]>

const EMPTY_WORKSPACES: readonly SpaceWorkspace[] = []
// Grey for a folder group, which has no colour of its own until the person picks one.
const FOLDER_GROUP_COLOR = '#737373'

let cached: { key: readonly unknown[]; catalog: SpaceCatalog } | null = null

/** Every space's workspaces: git worktrees by project, folder workspaces by their project. */
export function spaceCatalog(state: AppState): SpaceCatalog {
  const key = [
    state.repos,
    state.projectGroups,
    selectWorktreesByRepo(state),
    selectFolderWorkspaces(state)
  ]
  if (cached && cached.key.every((value, index) => value === key[index])) {
    return cached.catalog
  }
  const catalog = buildSpaceCatalog({
    repos: state.repos,
    projectGroups: state.projectGroups,
    worktreesByRepo: selectWorktreesByRepo(state),
    folderWorkspaces: selectFolderWorkspaces(state)
  })
  cached = { key, catalog }
  return catalog
}

/** The space's workspaces that are not archived. */
export function spaceWorktrees(state: AppState, space: SpaceId): readonly SpaceWorkspace[] {
  return spaceCatalog(state).bySpace.get(space) ?? EMPTY_WORKSPACES
}

/** The space a workspace belongs to: its project (or its folder group). */
export function spaceOfWorktree(state: AppState, worktreeId: string | null): SpaceId | null {
  return worktreeId ? (spaceCatalog(state).spaceOf.get(worktreeId) ?? null) : null
}

/** Every space, in the order the projects are listed, then folder groups. */
export function spaceIds(state: AppState): SpaceId[] {
  return [...state.repos.map((repo) => repo.id), ...spaceCatalog(state).folderGroups]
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
  return readSpaceRows(state.agentStatusByPaneKey.projection, spaceCatalog(state))
}

function readSpaceRows(
  projection: AppState['agentStatusByPaneKey']['projection'],
  catalog: SpaceCatalog
): Map<SpaceId, DashboardAgentRow[]> {
  const rows = new Map<SpaceId, DashboardAgentRow[]>()
  for (const [space, workspaces] of catalog.bySpace) {
    const chats = workspaces.flatMap((workspace) =>
      projection
        .list(workspace.id)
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

/** Spaces with an agent working or a chat waiting for you. */
function busySpaces(rows: SpaceRows): Set<SpaceId> {
  return new Set(
    [...rows].filter(([, chats]) => hasWorking(chats) || countWaiting(chats) > 0).map(([id]) => id)
  )
}

function dockFor(ids: readonly SpaceId[], docked: SpacesSaved['docked'], rows: SpaceRows) {
  return dockSpaces({ spaces: ids, pinned: dockedSpaces(docked, ids), busy: busySpaces(rows) })
}

/** The dock as it stands now, for ⌘1–9 and the swipe. */
export function currentDock(state: AppState): SpaceId[] {
  return dockFor(spaceIds(state), useSpaces.getState().docked, spaceRows(state))
}

/** Each space's working, waiting and last-activity state. */
export function spaceStatus(rows: SpaceRows, catalog: SpaceCatalog): Map<SpaceId, SpaceStatus> {
  const status = new Map<SpaceId, SpaceStatus>()
  for (const [id, workspaces] of catalog.bySpace) {
    const chats = rows.get(id)
    status.set(id, {
      working: hasWorking(chats),
      waiting: countWaiting(chats),
      lastActivityAt: Math.max(0, ...workspaces.map((workspace) => workspace.lastActivityAt))
    })
  }
  return status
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
  const catalog = useAppStore(spaceCatalog)
  const subscribe = useCallback(
    (listener: () => void) => projection.subscribeChanges(() => listener()),
    [projection]
  )
  const cursor = useSyncExternalStore(subscribe, () => projection.changeCursor())
  // The cursor moves when any agent's status changes; the projection itself stays the same object.
  return useMemo(
    () => (cursor >= 0 ? readSpaceRows(projection, catalog) : new Map()),
    [projection, catalog, cursor]
  )
}

export function useSpaceList(): SpaceInfo[] {
  const repos = useAppStore((state) => state.repos)
  const groups = useAppStore((state) => state.projectGroups)
  const folderGroups = useAppStore((state) => spaceCatalog(state).folderGroups)
  return useMemo(
    () => [
      ...repos.map((repo) => ({
        id: repo.id,
        name: repo.displayName,
        color: repo.badgeColor,
        icon: repo.repoIcon ?? null
      })),
      ...folderGroups.flatMap((id) => {
        const group = groups.find((entry) => entry.id === id)
        return group
          ? [{ id, name: group.name, color: group.color ?? FOLDER_GROUP_COLOR, icon: null }]
          : []
      })
    ],
    [folderGroups, groups, repos]
  )
}

/** The workspaces of the space on screen, archived ones left out. */
export function useSpaceWorkspaces(space: SpaceId | null): readonly SpaceWorkspace[] {
  return useAppStore((state) =>
    space ? (spaceCatalog(state).bySpace.get(space) ?? EMPTY_WORKSPACES) : EMPTY_WORKSPACES
  )
}

export function useShownSpace(): SpaceId | null {
  const picked = useSpaces((state) => state.current)
  return useAppStore((state) => shownSpace(state, picked))
}

export function useDock(rows: SpaceRows): SpaceId[] {
  const docked = useSpaces((state) => state.docked)
  const ids = useAppStore(useShallow(spaceIds))
  return useMemo(() => dockFor(ids, docked, rows), [rows, docked, ids])
}

/** Spaces by the user's project groups, in their order, with "Not in a group" last. */
export function useSpaceSections(noGroupName: string): NavSection[] {
  const repos = useAppStore((state) => state.repos)
  const groups = useAppStore((state) => state.projectGroups)
  const folderGroups = useAppStore((state) => spaceCatalog(state).folderGroups)
  return useMemo(
    () => groupSpaces({ repos, groups, folderGroups, noGroupName }),
    [repos, groups, folderGroups, noGroupName]
  )
}

/** Every space's workspaces, for the tree and the sheet. */
export function useSpaceCatalog(): SpaceCatalog {
  return useAppStore(spaceCatalog)
}

export function useSpaceStatus(rows: SpaceRows): Map<SpaceId, SpaceStatus> {
  const catalog = useSpaceCatalog()
  return useMemo(() => spaceStatus(rows, catalog), [rows, catalog])
}

/** The spaces pinned to the dock (put there by the person, or the first few by default). */
export function usePinnedSpaces(): SpaceId[] {
  const docked = useSpaces((state) => state.docked)
  const ids = useAppStore(useShallow(spaceIds))
  return useMemo(() => dockedSpaces(docked, ids).filter((id) => ids.includes(id)), [docked, ids])
}
