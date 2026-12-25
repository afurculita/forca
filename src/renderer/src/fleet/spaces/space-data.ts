import { useCallback, useMemo, useSyncExternalStore } from 'react'
import type { AppState } from '@/store/types'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import type { Worktree } from '../../../../shared/worktree/types'
import { shallow } from '@/store/shallow'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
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
import { useSpaceRecords } from './space-records-store'
import {
  spaceListEntries,
  spaceOfRepoMap,
  type SpaceListEntry,
  type SpaceRecordsSaved
} from './space-records'
import { dockSpaces, groupSpaces, type NavSection, type SpaceStatus } from './space-nav-model'

/** A space as the sidebar draws it: the project's icon when it has one, else its colour and letter. */
export type SpaceInfo = { id: SpaceId; name: string; color: string; icon: RepoIcon | null }

export type SpaceRows = ReadonlyMap<SpaceId, readonly DashboardAgentRow[]>

const EMPTY_WORKSPACES: readonly SpaceWorkspace[] = []
// Grey for a folder group, which has no colour of its own until the person picks one.
const FOLDER_GROUP_COLOR = '#737373'

type Records = SpaceRecordsSaved['records']

/** The store fields the space catalog is built from. */
const CATALOG_KEYS = ['repos', 'projectGroups', 'worktreesByRepo', 'folderWorkspaces'] as const
type CatalogState = Pick<AppState, (typeof CATALOG_KEYS)[number]>
const SHOWN_SPACE_KEYS = [...CATALOG_KEYS, 'activeWorktreeId'] as const
type ShownSpaceState = Pick<AppState, (typeof SHOWN_SPACE_KEYS)[number]>
type SpaceRowsState = CatalogState & Pick<AppState, 'agentStatusByPaneKey'>

const records = (): Records => useSpaceRecords.getState().records

let cached: { key: readonly unknown[]; catalog: SpaceCatalog } | null = null

/** Every space's workspaces: git worktrees by space, folder workspaces by their project's space. */
export function spaceCatalog(state: CatalogState, spaceRecords: Records = records()): SpaceCatalog {
  return catalogFor(state, spaceRecords)
}

// The records come in as an argument, so React selectors read no other store.
function catalogFor(state: CatalogState, spaceRecords: Records): SpaceCatalog {
  const key = [
    state.repos,
    state.projectGroups,
    selectWorktreesByRepo(state),
    selectFolderWorkspaces(state),
    spaceRecords
  ]
  if (cached && cached.key.every((value, index) => value === key[index])) {
    return cached.catalog
  }
  const catalog = buildSpaceCatalog({
    repos: state.repos,
    projectGroups: state.projectGroups,
    worktreesByRepo: selectWorktreesByRepo(state),
    folderWorkspaces: selectFolderWorkspaces(state),
    repoSpace: spaceOfRepoMap(state.repos, spaceRecords)
  })
  cached = { key, catalog }
  return catalog
}

/** The space's workspaces that are not archived. */
export function spaceWorktrees(state: CatalogState, space: SpaceId): readonly SpaceWorkspace[] {
  return spaceCatalog(state).bySpace.get(space) ?? EMPTY_WORKSPACES
}

/** The space a workspace belongs to: its project (or its folder group). */
export function spaceOfWorktree(state: CatalogState, worktreeId: string | null): SpaceId | null {
  return worktreeId ? (spaceCatalog(state).spaceOf.get(worktreeId) ?? null) : null
}

let cachedEntries: { repos: unknown; records: Records; entries: SpaceListEntry[] } | null = null

/** Every space (projects by themselves and space records), in project-list order. */
export function spaceEntries(
  state: Pick<AppState, 'repos'>,
  spaceRecords: Records = records()
): SpaceListEntry[] {
  return entriesFor(state, spaceRecords)
}

function entriesFor(state: Pick<AppState, 'repos'>, spaceRecords: Records): SpaceListEntry[] {
  if (cachedEntries?.repos !== state.repos || cachedEntries.records !== spaceRecords) {
    cachedEntries = {
      repos: state.repos,
      records: spaceRecords,
      entries: spaceListEntries(state.repos, spaceRecords)
    }
  }
  return cachedEntries.entries
}

/** Every space, in the order the projects are listed, then folder groups. */
export function spaceIds(state: CatalogState, spaceRecords: Records = records()): SpaceId[] {
  return idsFor(state, spaceRecords)
}

function idsFor(state: CatalogState, spaceRecords: Records): SpaceId[] {
  return [
    ...entriesFor(state, spaceRecords).map((entry) => entry.id),
    ...catalogFor(state, spaceRecords).folderGroups
  ]
}

/** The space on screen: the one picked, else the active workspace's project, else the first. */
export function shownSpace(state: ShownSpaceState, picked: SpaceId | null): SpaceId | null {
  return shownSpaceFor(state, picked, records())
}

function shownSpaceFor(
  state: ShownSpaceState,
  picked: SpaceId | null,
  spaceRecords: Records
): SpaceId | null {
  const ids = idsFor(state, spaceRecords)
  if (picked && ids.includes(picked)) {
    return picked
  }
  const active = state.activeWorktreeId
  const own = active ? catalogFor(state, spaceRecords).spaceOf.get(active) : undefined
  return own ?? ids[0] ?? null
}

/** The chats (top-level agent rows, no subagents) of every space. */
export function spaceRows(state: SpaceRowsState): Map<SpaceId, DashboardAgentRow[]> {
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
export function currentDock(state: SpaceRowsState): SpaceId[] {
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
  const projection = useAppStoreKey('agentStatusByPaneKey', (statuses) => statuses.projection)
  const catalog = useSpaceCatalog()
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
  const spaceRecords = useSpaceRecords((state) => state.records)
  const entries = useAppStoreFields(['repos'], (state) => entriesFor(state, spaceRecords))
  const groups = useAppStoreKey('projectGroups')
  const folderGroups = useAppStoreFields(
    CATALOG_KEYS,
    (state) => catalogFor(state, spaceRecords).folderGroups
  )
  return useMemo(
    () => [
      ...entries.map((entry) => ({
        id: entry.id,
        name: entry.displayName,
        color: entry.color,
        icon: entry.icon
      })),
      ...folderGroups.flatMap((id) => {
        const group = groups.find((entry) => entry.id === id)
        return group
          ? [{ id, name: group.name, color: group.color ?? FOLDER_GROUP_COLOR, icon: null }]
          : []
      })
    ],
    [folderGroups, groups, entries]
  )
}

/** The workspaces of the space on screen, archived ones left out. */
export function useSpaceWorkspaces(space: SpaceId | null): readonly SpaceWorkspace[] {
  const catalog = useSpaceCatalog()
  return space ? (catalog.bySpace.get(space) ?? EMPTY_WORKSPACES) : EMPTY_WORKSPACES
}

export function useShownSpace(): SpaceId | null {
  const picked = useSpaces((state) => state.current)
  const spaceRecords = useSpaceRecords((state) => state.records)
  return useAppStoreFields(SHOWN_SPACE_KEYS, (state) => shownSpaceFor(state, picked, spaceRecords))
}

let lastSpaceIds: SpaceId[] = []

/** The space ids, kept as the same array while they stay equal so subscribers do not loop. */
function stableSpaceIds(state: CatalogState, spaceRecords: Records): SpaceId[] {
  const next = idsFor(state, spaceRecords)
  if (!shallow(lastSpaceIds, next)) {
    lastSpaceIds = next
  }
  return lastSpaceIds
}

function useSpaceIds(): SpaceId[] {
  const spaceRecords = useSpaceRecords((state) => state.records)
  return useAppStoreFields(CATALOG_KEYS, (state) => stableSpaceIds(state, spaceRecords))
}

export function useDock(rows: SpaceRows): SpaceId[] {
  const docked = useSpaces((state) => state.docked)
  const ids = useSpaceIds()
  return useMemo(() => dockFor(ids, docked, rows), [rows, docked, ids])
}

/** Spaces by the user's project groups, in their order, with "Not in a group" last. */
export function useSpaceSections(noGroupName: string): NavSection[] {
  const spaceRecords = useSpaceRecords((state) => state.records)
  const repos = useAppStoreFields(['repos'], (state) => entriesFor(state, spaceRecords))
  const groups = useAppStoreKey('projectGroups')
  const folderGroups = useAppStoreFields(
    CATALOG_KEYS,
    (state) => catalogFor(state, spaceRecords).folderGroups
  )
  return useMemo(
    () => groupSpaces({ repos, groups, folderGroups, noGroupName }),
    [repos, groups, folderGroups, noGroupName]
  )
}

const FIND_WORKTREE_KEYS = [
  'worktreesByRepo',
  'repos',
  'activeWorktreeId',
  'activeWorkspaceExecutionHostId'
] as const

/** `findWorktreeById(state, id)`, read again only when a field it reads changes. */
export function useFoundWorktree(worktreeId: string | null): Worktree | null {
  return useAppStoreFields(FIND_WORKTREE_KEYS, (state) =>
    worktreeId ? findWorktreeById(state, worktreeId) : null
  )
}

/** Every space's workspaces, for the tree and the sheet. */
export function useSpaceCatalog(): SpaceCatalog {
  const spaceRecords = useSpaceRecords((state) => state.records)
  return useAppStoreFields(CATALOG_KEYS, (state) => catalogFor(state, spaceRecords))
}

export function useSpaceStatus(rows: SpaceRows): Map<SpaceId, SpaceStatus> {
  const catalog = useSpaceCatalog()
  return useMemo(() => spaceStatus(rows, catalog), [rows, catalog])
}

/** The spaces pinned to the dock (put there by the person, or the first few by default). */
export function usePinnedSpaces(): SpaceId[] {
  const docked = useSpaces((state) => state.docked)
  const ids = useSpaceIds()
  return useMemo(() => dockedSpaces(docked, ids).filter((id) => ids.includes(id)), [docked, ids])
}
