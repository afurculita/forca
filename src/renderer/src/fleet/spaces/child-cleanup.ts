// Forca fork: finishing a child workspace (fleet/plans/child-workspaces.md, step 4). After a merge
// the child goes away by itself; "Throw away" removes a child Forca made; a folder or a workspace
// that was moved under another only loses the parent link. A folder's files are never touched.
import { toast } from 'sonner'
import { refreshChildStates } from './child-state-store'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { getWorktreeOnHostFromState } from '@/store/workspaces/selection/worktree-on-host-selector'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { runWorktreeDeletesInParallel } from '@/components/sidebar/workspace-actions/deletion/worktree-delete-execution'
import type { MergeParent } from '../chat-worktrees/merge-into-parent-action'
import { finishChildTasks } from '../trackers/work/task-child'

const MADE_KEY = 'forca.childWorkspaces.made.v1'
const RPC_TIMEOUT_MS = 60_000

function readMade(): string[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(MADE_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Notes a workspace Forca made as a child, so it may offer "Throw away" for it later. */
export function markMadeChild(worktreeId: string): void {
  try {
    const made = readMade().filter((id) => id !== worktreeId)
    // The newest few hundred are plenty; old ones are long gone.
    window.localStorage.setItem(MADE_KEY, JSON.stringify([...made, worktreeId].slice(-300)))
  } catch {
    // Without storage the child shows "Remove from list", the safe choice.
  }
}

/** True for a child Forca made. One moved under a parent, or made before this was kept, is
 *  only ever taken off the list. */
export function wasMadeAsChild(worktreeId: string): boolean {
  return readMade().includes(worktreeId)
}

function deleteTarget(worktreeId: string) {
  const target = getWorktreeOnHostFromState(useAppStore.getState(), worktreeId, undefined)
  return target && !target.isMainWorktree ? target : null
}

async function dropBranch(args: {
  repoPath: string
  branch: string
  into?: string
  force?: boolean
}): Promise<void> {
  await callRuntimeRpc<{ dropped: boolean }>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetWorktreeMerge.dropBranch',
    args,
    { timeoutMs: RPC_TIMEOUT_MS }
  ).catch(() => undefined)
}

/** After a good merge: back to the parent, then the child's worktree goes (its tabs with it) and
 *  its branch too, once git confirms the parent holds the branch's last commit. */
export async function removeMergedChild(childId: string, parent: MergeParent): Promise<void> {
  const target = deleteTarget(childId)
  if (!target) {
    return
  }
  activateAndRevealWorkspace(parent.parentId)
  await runWorktreeDeletesInParallel([target], {
    suppressPreservedBranchToast: true,
    onPreservedBranch: (kept) =>
      void dropBranch({
        repoPath: parent.parentPath,
        branch: kept.branchName,
        into: parent.parentBranch
      })
  })
}

/** "Throw away": the worktree, its edits and its branch go. The caller asked first when work would
 *  be lost. */
export async function throwAwayChild(childId: string): Promise<void> {
  const target = deleteTarget(childId)
  if (!target) {
    return
  }
  const parentId = useAppStore.getState().worktreeLineageById[childId]?.parentWorktreeId
  const parentPath = parentId ? findKnownWorktreeById(useAppStore.getState(), parentId)?.path : null
  if (parentId && useAppStore.getState().activeWorktreeId === childId) {
    activateAndRevealWorkspace(parentId)
  }
  await runWorktreeDeletesInParallel([target], {
    force: true,
    suppressPreservedBranchToast: true,
    onPreservedBranch: (kept) =>
      void dropBranch({ repoPath: parentPath ?? target.path, branch: kept.branchName, force: true })
  })
}

/** Takes the child off its parent's list; the workspace and its files stay as they are. */
export async function removeFromList(childId: string): Promise<void> {
  try {
    await useAppStore.getState().updateWorktreeLineage(childId, { noParent: true })
  } catch (error) {
    toast.error(readIpcErrorDetail(error) ?? String(error))
  }
}

/** "Done" for a folder child: its tabs close and it leaves the list. Its files stay. */
export async function finishFolderChild(childId: string): Promise<void> {
  const state = useAppStore.getState()
  const parentId = state.worktreeLineageById[childId]?.parentWorktreeId
  if (parentId && state.activeWorktreeId === childId) {
    activateAndRevealWorkspace(parentId)
  }
  const tabs = (useAppStore.getState().unifiedTabsByWorktree[childId] ?? []).map((tab) => tab.id)
  if (tabs.length > 0) {
    useAppStore.getState().closeUnifiedTabs(tabs)
  }
  // Its tasks are done too (step 5); read before the parent link goes.
  const tasks = parentId
    ? finishChildTasks(childId, parentId, 'folder-done').catch(() => null)
    : null
  await removeFromList(childId)
  await tasks
}

/** Opens the child's Checks panel, where its Create PR flow starts. */
export function openCreatePr(childId: string): void {
  const store = useAppStore.getState()
  activateAndRevealWorkspace(childId)
  store.setRightSidebarOpen(true)
  store.setRightSidebarTab('checks')
}

/** "Commit and create PR": commits the child's files with its name, then opens Create PR. */
export async function commitAndCreatePr(childId: string): Promise<void> {
  const worktree = findKnownWorktreeById(useAppStore.getState(), childId)
  if (!worktree) {
    return
  }
  const result = await callRuntimeRpc<{ ok: true; files: number } | { ok: false; detail: string }>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetWorktreeMerge.commitAll',
    { path: worktree.path, message: worktree.displayName || worktree.branch || 'Work' },
    { timeoutMs: RPC_TIMEOUT_MS }
  ).catch((error: unknown) => ({ ok: false as const, detail: readIpcErrorDetail(error) ?? '' }))
  if (!result.ok) {
    toast.error(
      translate('fleet.childWorkspaces.commitFailed', 'Could not commit the edits: {{detail}}', {
        detail: result.detail
      })
    )
    return
  }
  // The row and head then say "Create PR" with the new commit, not "Commit and create PR".
  void refreshChildStates([childId])
  openCreatePr(childId)
}
