// Forca fork: a task's child workspace in the app: its link to the task, and what finishing it does
// to the task's status (fleet/plans/child-workspaces.md, step 5).
import { useAppStore } from '@/store'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import { autoStatusMove } from '../../../../../shared/fleet/trackers/fleet-auto-status'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspaceAttachment } from '../../../../../shared/worktree/types'
import { fleetTrackersClient, type FleetTrackersClient } from '../fleet-trackers-client'
import { linkedFleetItems, resolveLinkedTaskRef } from './fleet-task-links'
import { notifyFleetTasksChanged } from './fleet-task-change-events'
import { childTaskOutcome, nextPhaseAfter } from './task-child-model'

/** Adds task links to a workspace, keeping the ones it has. */
export async function linkWorkspaceToTasks(
  worktreeId: string,
  items: readonly WorkspaceAttachment[]
): Promise<void> {
  const state = useAppStore.getState()
  const base = findKnownWorktreeById(state, worktreeId)?.linkedItems ?? []
  const fresh = items.filter((item) => !base.some((known) => known.url === item.url))
  if (fresh.length === 0) {
    return
  }
  await state.updateWorktreeMeta(worktreeId, {
    linkedItemsBase: [...base],
    linkedItems: [...base, ...fresh],
    linkedItemsSelectionChanged: true
  })
}

export type NextPhase = { task: FleetTaskSummary; target: RuntimeClientTarget }

async function nextPhaseOf(
  client: FleetTrackersClient,
  task: FleetTask
): Promise<FleetTaskSummary | null> {
  const goalId = task.planning?.goalId
  if (!goalId) {
    return null
  }
  const [goals, page] = await Promise.all([
    client.goals(),
    client.search(task.ref.adapter, { sourceId: task.ref.sourceId, goalId, limit: 200 })
  ])
  return nextPhaseAfter(
    goals.find((goal) => goal.id === goalId) ?? null,
    page.tasks,
    fleetTaskUri(task.ref)
  )
}

/**
 * After a child is merged (or a folder child marked Done): its tasks move to Done, or the parent
 * carries them on (see `childTaskOutcome`). Reads the child before anything awaits, so the caller
 * may remove the child right after calling. Resolves to the goal's next phase, if one can start.
 */
export async function finishChildTasks(
  childId: string,
  parentId: string,
  kind: 'merged' | 'folder-done'
): Promise<NextPhase | null> {
  const state = useAppStore.getState()
  const child = findKnownWorktreeById(state, childId)
  const items = child ? linkedFleetItems(child) : []
  if (!child || items.length === 0) {
    return null
  }
  const parent = findKnownWorktreeById(state, parentId)
  const outcome = childTaskOutcome({
    kind,
    parentIsMain: parent?.isMainWorktree === true,
    parentIsChild: Boolean(state.worktreeLineageById[parentId]?.parentWorktreeId)
  })
  if (outcome === 'carry') {
    await linkWorkspaceToTasks(parentId, items)
    return null
  }
  const repo = state.repos.find((candidate) => candidate.id === child.repoId)
  const target = ipcOrRuntimeTargetForHostId(repo ? getRepoExecutionHostId(repo) : null) ?? {
    kind: 'local' as const
  }
  const client = fleetTrackersClient(target)
  let next: FleetTaskSummary | null = null
  for (const item of items) {
    const ref = await resolveLinkedTaskRef(item, client)
    if (!ref) {
      continue
    }
    const [task, fields] = await Promise.all([
      client.get(ref),
      client.fields(ref.adapter, ref.sourceId)
    ])
    const done = autoStatusMove('done', task.status, fields.statuses)
    if (done) {
      await client.update(ref, { statusId: done.id })
    }
    next ??= await nextPhaseOf(client, task)
  }
  notifyFleetTasksChanged()
  return next ? { task: next, target } : null
}
