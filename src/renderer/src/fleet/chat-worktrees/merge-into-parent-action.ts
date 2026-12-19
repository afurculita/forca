// Forca fork: "Merge into <parent>" for a chat worktree (fleet/plans/chat-worktrees.md, phase 3).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import { extractIpcErrorMessage, readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import type {
  WorktreeMergePreview,
  WorktreeMergeResult
} from '../../../../shared/fleet/chat-worktrees/worktree-merge-types'
import { BRANCH_SOURCE_KEYS, branchSource } from './chat-worktree-launch'
import { refreshChildStates } from '../spaces/child-state-store'
import { removeMergedChild } from '../spaces/child-cleanup'
import { finishChildTasks, type NextPhase } from '../trackers/work/task-child'

const MERGE_TIMEOUT_MS = 120_000

export type MergeParent = {
  parentId: string
  parentName: string
  parentBranch: string
  childPath: string
  parentPath: string
}

const isLocal = (hostId: string | undefined): boolean => !hostId || hostId === 'local'

/** Every store field mergeParentOf reads, so a React selector can wake on these alone. */
export const MERGE_PARENT_KEYS = [...BRANCH_SOURCE_KEYS, 'worktreeLineageById'] as const
type MergeParentState = Pick<AppState, (typeof MERGE_PARENT_KEYS)[number]>

/** The workspace this one came from, when both are git worktrees of one repo on this computer. */
export function mergeParentOf(state: MergeParentState, worktreeId: string): MergeParent | null {
  const parentId = state.worktreeLineageById[worktreeId]?.parentWorktreeId
  if (!parentId) {
    return null
  }
  const child = branchSource(state, worktreeId)
  const parent = branchSource(state, parentId)
  if (!child || !parent || child.repoId !== parent.repoId) {
    return null
  }
  if (!isLocal(child.hostId) || !isLocal(parent.hostId) || child.path === parent.path) {
    return null
  }
  return {
    parentId,
    parentName: parent.name,
    parentBranch: parent.branch,
    childPath: child.path,
    parentPath: parent.path
  }
}

/** The parent's name, or null; a stable string for React selectors. */
export function mergeParentName(
  state: MergeParentState,
  worktreeId: string | undefined
): string | null {
  return worktreeId ? (mergeParentOf(state, worktreeId)?.parentName ?? null) : null
}

function stopMessage(
  result: Extract<WorktreeMergeResult, { ok: false }>,
  parent: MergeParent
): string {
  const detail = result.detail ?? ''
  switch (result.reason) {
    case 'child-dirty':
      return translate(
        'fleet.chatWorktrees.mergeChildDirty',
        'This worktree has edits that are not committed ({{files}}). Commit them first.',
        { files: detail }
      )
    case 'parent-dirty':
      return translate(
        'fleet.childWorkspaces.mergeParentClash',
        '{{name}} has edits in {{files}}. Commit them first.',
        { name: parent.parentName, files: detail }
      )
    case 'commit-failed':
      return translate(
        'fleet.childWorkspaces.commitFailed',
        'Could not commit the edits: {{detail}}',
        { detail }
      )
    case 'nothing':
      return translate(
        'fleet.chatWorktrees.mergeNothing',
        'Nothing to merge: this worktree has no commits that {{branch}} lacks.',
        { branch: parent.parentBranch }
      )
    case 'conflict':
      return translate(
        'fleet.chatWorktrees.mergeConflict',
        'Rebasing onto {{branch}} hit conflicts, so nothing changed. Ask the agent to rebase onto {{branch}} and fix them.',
        { branch: parent.parentBranch }
      )
    case 'parent-moved':
      return translate(
        'fleet.chatWorktrees.mergeParentMoved',
        '{{branch}} could not move forward, so {{name}} is unchanged.',
        { branch: parent.parentBranch, name: parent.parentName }
      )
    default:
      return translate(
        'fleet.chatWorktrees.mergeNotPossible',
        'These two workspaces cannot be merged: both need to be on a branch of one repo.'
      )
  }
}

/** A merged phase's toast offers the goal's next phase, started in a child of the same parent. */
function offerNextPhase(
  toastId: string | number,
  merged: string,
  next: NextPhase | null,
  parentId: string
): void {
  if (!next) {
    return
  }
  toast.success(merged, {
    id: toastId,
    action: {
      label: translate('fleet.childWorkspaces.startNext', 'Start next: {{key}} {{title}}', {
        key: next.task.key,
        title: next.task.title
      }),
      onClick: () => {
        // Loaded on click: the phase starter pulls in the chat launch code.
        void import('../trackers/sidebar/start-phase-chat').then(({ startPhaseChat }) =>
          startPhaseChat({
            target: next.target,
            worktreeId: parentId,
            ref: next.task.ref,
            source: 'sidebar'
          })
        )
      }
    }
  })
}

/** Rebases this worktree's branch onto its parent's, then moves the parent's branch forward to it.
 *  Says the outcome in a toast. After a merge the child goes away by itself: its tabs close and
 *  its worktree and branch are removed (fleet/plans/child-workspaces.md, step 4). `cleanUp: false`
 *  keeps it (moving a chat back keeps working there). */
export async function mergeIntoParent(
  worktreeId: string,
  options: { cleanUp?: boolean; commitMessage?: string } = {}
): Promise<boolean> {
  const cleanUp = options.cleanUp ?? true
  const parent = mergeParentOf(useAppStore.getState(), worktreeId)
  if (!parent) {
    return false
  }
  const toastId = toast.loading(
    translate('fleet.chatWorktrees.merging', 'Merging into {{name}}…', { name: parent.parentName })
  )
  try {
    const result = await callRuntimeRpc<WorktreeMergeResult>(
      runtimeTargetForOwnerEnvironment(null),
      'fleetWorktreeMerge.intoParent',
      {
        childPath: parent.childPath,
        parentPath: parent.parentPath,
        ...(options.commitMessage ? { commitMessage: options.commitMessage } : {})
      },
      { timeoutMs: MERGE_TIMEOUT_MS }
    )
    if (!result.ok && result.reason === 'nothing' && !cleanUp) {
      // Moving a chat back: the parent already has everything.
      toast.dismiss(toastId)
      return true
    }
    // The child rows count commits again: a merge leaves nothing, a stop may have changed files.
    void refreshChildStates([worktreeId])
    if (!result.ok) {
      toast.error(stopMessage(result, parent), { id: toastId })
      return false
    }
    const merged =
      result.commits === 1
        ? translate('fleet.chatWorktrees.mergedOne', 'Merged 1 commit into {{branch}}.', {
            branch: result.parentBranch
          })
        : translate('fleet.chatWorktrees.merged', 'Merged {{count}} commits into {{branch}}.', {
            count: result.commits,
            branch: result.parentBranch
          })
    toast.success(merged, { id: toastId })
    if (cleanUp) {
      // The child's tasks are read before it goes; their status moves while it is removed.
      const tasks = finishChildTasks(worktreeId, parent.parentId, 'merged').catch(() => null)
      await removeMergedChild(worktreeId, parent).catch((error: unknown) => {
        toast.error(readIpcErrorDetail(error) ?? String(error))
      })
      offerNextPhase(toastId, merged, await tasks, parent.parentId)
    }
    return true
  } catch (error) {
    toast.error(
      extractIpcErrorMessage(
        error,
        translate('fleet.chatWorktrees.mergeFailed', 'Could not merge into {{name}}.', {
          name: parent.parentName
        })
      ),
      { id: toastId }
    )
    return false
  }
}

/** What "Merge" would bring into the parent and what is in its way, for the merge preview
 *  (fleet/plans/child-workspaces.md, step 3). Null when the two can't be merged here. */
export async function previewMerge(worktreeId: string): Promise<WorktreeMergePreview | null> {
  const parent = mergeParentOf(useAppStore.getState(), worktreeId)
  if (!parent) {
    return null
  }
  return callRuntimeRpc<WorktreeMergePreview>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetWorktreeMerge.preview',
    { childPath: parent.childPath, parentPath: parent.parentPath },
    { timeoutMs: MERGE_TIMEOUT_MS }
  )
}
