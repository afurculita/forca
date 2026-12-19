// Forca fork: a task's child workspace, as plain rules (fleet/plans/child-workspaces.md, step 5).
import { isDraftGoal, type FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { canStartPhase } from '../../../../../shared/fleet/trackers/phase-start'
import { byCreation, workKind } from '../../../../../shared/fleet/trackers/work-kinds'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { isWorktreeRetiredByRemoval } from '../../../../../shared/worktree/removal/removal-visibility'
import type { WorkspaceAttachment, Worktree } from '../../../../../shared/worktree/types'
import { itemLinksTask, linkedFleetItems } from './fleet-task-links'

/** The link a child made for a task carries, so the Work panel and a second Start find it. */
export function taskLinkItem(task: Pick<FleetTask, 'key' | 'title' | 'ref'>): WorkspaceAttachment {
  return {
    provider: 'fleet',
    type: 'issue',
    number: 0,
    identifier: task.key,
    title: `${task.key} ${task.title}`,
    url: fleetTaskUri(task.ref)
  }
}

/** The task's child that is still around, so Start opens it instead of making a second one. */
export function liveTaskChild(
  worktrees: readonly Worktree[],
  hasParent: (worktreeId: string) => boolean,
  task: Pick<FleetTaskSummary, 'ref' | 'url'>
): Worktree | null {
  return (
    worktrees.find(
      (worktree) =>
        !worktree.isArchived &&
        !isWorktreeRetiredByRemoval(worktree) &&
        hasParent(worktree.id) &&
        linkedFleetItems(worktree).some((item) => itemLinksTask(item, task))
    ) ?? null
  )
}

/**
 * What finishing a child does to its tasks. Merged into the repo's default-branch checkout, or a
 * folder marked Done: the task is done. Merged into any other workspace (a child itself, or a
 * feature branch): the parent carries the task on, and it is done when that parent lands.
 */
export function childTaskOutcome(args: {
  kind: 'merged' | 'folder-done'
  parentIsMain: boolean
  parentIsChild: boolean
}): 'done' | 'carry' {
  if (args.kind === 'folder-done') {
    return 'done'
  }
  return args.parentIsMain && !args.parentIsChild ? 'done' : 'carry'
}

/** The goal's next phase to start once `doneUri` is done; none while another phase runs. */
export function nextPhaseAfter(
  goal: FleetGoal | null,
  tasks: readonly FleetTaskSummary[],
  doneUri: string
): FleetTaskSummary | null {
  if (!goal || isDraftGoal(goal)) {
    return null
  }
  const phases = tasks
    .filter((task) => workKind(task) === 'phase' && fleetTaskUri(task.ref) !== doneUri)
    .sort(byCreation)
  if (phases.some((task) => task.status?.category === 'doing')) {
    return null
  }
  return phases.find(canStartPhase) ?? null
}
