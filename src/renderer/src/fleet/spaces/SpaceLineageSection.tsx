import React, { useCallback, useMemo } from 'react'
import { ChevronRight, CornerLeftUp, FolderGit2, Plus } from 'lucide-react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeMap } from '@/store/slices/worktrees/listing/use-worktree-catalog'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import type { Worktree } from '../../../../shared/worktree/types'
import { getProjectedWorktreeLineageChildrenByParentId } from '../../../../shared/sidebar-list/lineage/worktree-lineage-projection'
import { useSpaces } from './spaces-store'
import { spaceOfWorktree, useSpaceCatalog, type SpaceInfo, type SpaceRows } from './space-data'
import { workspaceOrder, type SpaceWorkspace } from './space-workspaces'
import { descendantIds, lineagePath, lineageTree, type LineageNode } from './space-lineage'
import { SpaceSquare } from './SpaceIcon'
import { BRANCH_SOURCE_KEYS, canBranchChatWorktree } from '../chat-worktrees/chat-worktree-launch'
import { openStartBoxInChild } from '../start-box/start-box-store'
import { ChildPlacesMenu } from './ChildPlacesMenu'
import { ChildFinishButton, ChildRowMenu, ChildWordLabel } from './ChildFinish'
import { finishFirst, type ChildStatus } from './child-finish'
import { chatState, useChildStatuses } from './use-child-statuses'

/** "+" on the header: opens the Start box set to start a task in a new branch of the active
 *  workspace (fleet/plans/child-workspaces.md). The menu beside it picks another repo or a folder. */
function NewChildButton(): React.JSX.Element {
  const t = useTranslate()
  const title = t('fleet.childWorkspaces.newChild', 'New child')
  return (
    <button
      type="button"
      data-testid="forca-new-child"
      aria-label={title}
      title={title}
      onClick={() => openStartBoxInChild()}
      className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <Plus className="size-3.5" />
    </button>
  )
}

const NO_STATUS: ChildStatus = { word: null, finish: null }

/** Children with something to finish come first (fleet/plans/child-workspaces.md, step 2). */
function sortedNodes(
  nodes: readonly LineageNode[],
  statusOf: (worktreeId: string) => ChildStatus
): LineageNode[] {
  return finishFirst(nodes, (node) => statusOf(node.id).finish !== null)
}

// A node is folded until opened; the open ones are saved with the folded groups under this prefix.
const OPEN_PREFIX = 'lineage-open:'

export type Lineage = {
  childrenById: ReadonlyMap<string, readonly Worktree[]>
  parentById: ReadonlyMap<string, string>
  worktrees: ReadonlyMap<string, Worktree>
}

/** Upstream's child workspaces (lineage), by parent and by child. Archived children are left out. */
export function useLineage(): Lineage {
  const lineageById = useAppStoreKey('worktreeLineageById')
  const worktrees = useWorktreeMap()
  return useMemo(() => {
    const projected = getProjectedWorktreeLineageChildrenByParentId(lineageById, worktrees)
    const childrenById = new Map<string, Worktree[]>()
    const parentById = new Map<string, string>()
    for (const [parent, children] of projected) {
      const shown = children
        .filter((child) => !child.isArchived)
        .sort((a, b) => a.displayName.localeCompare(b.displayName))
      childrenById.set(parent, shown)
      for (const child of shown) {
        parentById.set(child.id, parent)
      }
    }
    return { childrenById, parentById, worktrees }
  }, [lineageById, worktrees])
}

/** Opens a workspace and shows its space, even when it lives in another space. */
function goToWorkspace(worktreeId: string): void {
  const space = spaceOfWorktree(useAppStore.getState(), worktreeId)
  if (space) {
    useSpaces.getState().enter(space, worktreeId, Date.now())
  }
  activateAndRevealWorkspace(worktreeId)
}

/** The workspace whose parents the path shows: the active one when it is here, else the first. */
function pathAnchor(
  workspaces: readonly SpaceWorkspace[],
  activeId: string | null,
  parentById: ReadonlyMap<string, string>
): string | null {
  const here = workspaces.filter((workspace) => parentById.has(workspace.id))
  return (
    here.find((workspace) => workspace.id === activeId)?.id ?? workspaceOrder(here)[0]?.id ?? null
  )
}

/** "↖ workspace › products": the parents of this space's workspace. A click goes up. */
export function SpaceLineagePath({
  workspaces
}: {
  workspaces: readonly SpaceWorkspace[]
}): React.JSX.Element | null {
  const t = useTranslate()
  const lineage = useLineage()
  const activeId = useAppStoreKey('activeWorktreeId')
  const anchor = pathAnchor(workspaces, activeId, lineage.parentById)
  if (!anchor) {
    return null
  }
  const path = lineagePath(anchor, (id) => lineage.parentById.get(id))
  return (
    <nav
      data-forca-space-lineage-path
      aria-label={t('fleet.spaces.lineage.parents', 'Parent workspaces')}
      className="flex min-w-0 items-center gap-1 px-3 pt-1 text-[11.5px] text-muted-foreground"
    >
      <CornerLeftUp aria-hidden className="size-3 shrink-0" />
      {path.map((id, index) => (
        <React.Fragment key={id}>
          {index > 0 ? <span aria-hidden>›</span> : null}
          <button
            type="button"
            onClick={() => goToWorkspace(id)}
            className="min-w-0 truncate rounded px-0.5 outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
          >
            {lineage.worktrees.get(id)?.displayName ?? id}
          </button>
        </React.Fragment>
      ))}
    </nav>
  )
}

function ChildRow({
  node,
  depth,
  lineage,
  chatsOf,
  spaceOf,
  spaces,
  current,
  statusOf
}: {
  node: LineageNode
  depth: number
  lineage: Lineage
  chatsOf: (worktreeId: string) => readonly DashboardAgentRow[]
  spaceOf: (worktreeId: string) => string | undefined
  spaces: readonly SpaceInfo[]
  current: string
  statusOf: (worktreeId: string) => ChildStatus
}): React.JSX.Element | null {
  const t = useTranslate()
  const openKey = OPEN_PREFIX + node.id
  const open = useSpaces((state) => state.foldedGroups.includes(openKey))
  const activeId = useAppStoreKey('activeWorktreeId')
  const worktree = lineage.worktrees.get(node.id)
  // A child in another repo or a folder says where it lives, so it never looks like a branch here.
  const parentRepoId = lineage.worktrees.get(lineage.parentById.get(node.id) ?? '')?.repoId
  const otherRepoId =
    worktree && parentRepoId && worktree.repoId !== parentRepoId ? worktree.repoId : null
  const pickPlace = useCallback(
    (repos: AppState['repos']) =>
      otherRepoId ? (repos.find((repo) => repo.id === otherRepoId)?.displayName ?? null) : null,
    [otherRepoId]
  )
  const place = useAppStoreKey('repos', pickPlace)
  if (!worktree) {
    return null
  }
  const hasChildren = node.children.length > 0
  // A folded row shows the state of everything under it, so a busy grandchild is not hidden.
  const ids = open ? [node.id] : [node.id, ...descendantIds(node)]
  const state = chatState(ids.flatMap(chatsOf))
  const space = spaces.find((entry) => entry.id === spaceOf(node.id))
  const status = statusOf(node.id)
  return (
    <div data-forca-space-child={node.id}>
      <ChildRowMenu
        childId={node.id}
        name={worktree.displayName}
        status={status}
        kind={status.kind ?? 'branch'}
      >
        <div
          className={cn(
            'group/child flex h-7 w-full min-w-0 items-center gap-1 rounded-md pe-2 text-[12.5px] text-foreground/85 hover:bg-accent/60',
            activeId === node.id && 'bg-accent text-foreground'
          )}
          style={{ paddingInlineStart: 4 + depth * 14 }}
        >
          {hasChildren ? (
            <button
              type="button"
              aria-expanded={open}
              aria-label={
                open
                  ? t('fleet.spaces.lineage.fold', 'Hide child workspaces')
                  : t('fleet.spaces.lineage.unfold', 'Show child workspaces')
              }
              onClick={() => useSpaces.getState().toggleFolded(openKey)}
              className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
            >
              <ChevronRight
                aria-hidden
                className={cn('size-3 transition-transform', open && 'rotate-90')}
              />
            </button>
          ) : (
            <span aria-hidden className="size-4 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => goToWorkspace(node.id)}
            className="flex h-full min-w-0 flex-1 items-center gap-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {space && space.id !== current ? (
              <SpaceSquare space={space} size="xs" />
            ) : (
              <FolderGit2 aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0 flex-1 truncate">
              {worktree.displayName}
              {place ? (
                <span className="text-muted-foreground" data-forca-child-place>
                  {' · '}
                  {place}
                </span>
              ) : null}
            </span>
            {hasChildren && !open ? (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {descendantIds(node).length}
              </span>
            ) : null}
            <ChildWordLabel status={status} />
            {state ? <AgentStateDot state={state} size="sm" /> : null}
          </button>
          <ChildFinishButton status={status} childId={node.id} />
        </div>
      </ChildRowMenu>
      {open
        ? sortedNodes(node.children, statusOf).map((child) => (
            <ChildRow
              key={child.id}
              node={child}
              depth={depth + 1}
              lineage={lineage}
              chatsOf={chatsOf}
              spaceOf={spaceOf}
              spaces={spaces}
              current={current}
              statusOf={statusOf}
            />
          ))
        : null}
    </div>
  )
}

/**
 * Child workspaces: the workspaces made under this space's workspaces (upstream's lineage), as a
 * tree. They often live in other projects, so each row shows its space's icon, and a click goes
 * to that space. Rows start folded; the first level always shows.
 */
export function SpaceChildWorkspaces({
  space,
  spaces,
  workspaces,
  rows,
  label
}: {
  space: string
  spaces: readonly SpaceInfo[]
  workspaces: readonly SpaceWorkspace[]
  rows: SpaceRows
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element | null {
  const t = useTranslate()
  const lineage = useLineage()
  const catalog = useSpaceCatalog()
  // The "+" makes a child of the active workspace, so it shows only while that workspace is here.
  const activeId = useAppStoreKey('activeWorktreeId')
  const activeHere = workspaces.some((workspace) => workspace.id === activeId)
  const canBranch = useAppStoreFields(BRANCH_SOURCE_KEYS, (state) =>
    activeId && activeHere ? canBranchChatWorktree(state, activeId) : false
  )
  const tree = useMemo(
    () =>
      lineageTree(
        workspaceOrder(workspaces).map((workspace) => workspace.id),
        (id) => (lineage.childrenById.get(id) ?? []).map((child) => child.id)
      ),
    [workspaces, lineage]
  )
  const allIds = useMemo(() => tree.flatMap((node) => [node.id, ...descendantIds(node)]), [tree])
  const chatsByWorktree = useMemo(() => {
    const map = new Map<string, DashboardAgentRow[]>()
    for (const list of rows.values()) {
      for (const row of list) {
        const mine = map.get(row.tab.worktreeId)
        if (mine) {
          mine.push(row)
        } else {
          map.set(row.tab.worktreeId, [row])
        }
      }
    }
    return map
  }, [rows])
  const chatsOf = useCallback(
    (id: string): readonly DashboardAgentRow[] => chatsByWorktree.get(id) ?? [],
    [chatsByWorktree]
  )
  const statuses = useChildStatuses(allIds, lineage, chatsOf)
  const statusOf = useCallback((id: string) => statuses.get(id) ?? NO_STATUS, [statuses])
  const activeWorktree = activeId ? lineage.worktrees.get(activeId) : undefined
  // The header stays with no children yet, so "+" is always one click away.
  if (tree.length === 0 && !activeHere) {
    return null
  }
  return (
    <div data-forca-space-children={space}>
      {label(
        <>
          <span>{t('fleet.spaces.lineage.title', 'Child workspaces')}</span>
          {activeHere ? (
            <ChildPlacesMenu
              parentName={activeWorktree?.displayName ?? ''}
              parentRepoId={activeWorktree?.repoId ?? null}
              canBranch={canBranch}
            />
          ) : null}
          {activeHere && canBranch ? <NewChildButton /> : null}
        </>
      )}
      <div className="flex flex-col gap-px px-1">
        {sortedNodes(tree, statusOf).map((node) => (
          <ChildRow
            key={node.id}
            node={node}
            depth={0}
            lineage={lineage}
            chatsOf={chatsOf}
            spaceOf={(id) => catalog.spaceOf.get(id)}
            spaces={spaces}
            current={space}
            statusOf={statusOf}
          />
        ))}
      </div>
    </div>
  )
}
