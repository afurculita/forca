// Forca fork: when a workspace moves on Orca's workspace board, move its linked fleet task too.
import { toast } from 'sonner'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import type {
  WorkspaceAttachment,
  WorkspaceStatusDefinition,
  Worktree
} from '../../../../../shared/worktree/types'
import { isTrackerAdapterId } from '../../../../../shared/fleet/trackers/tracker-types'
import {
  matchTaskStatus,
  refFromFleetTaskUri
} from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'

function linkedFleetItems(worktree: Worktree): WorkspaceAttachment[] {
  const items = (worktree.linkedItems ?? []).filter((item) => item.provider === 'fleet')
  const legacy = worktree.linkedWorkItem
  if (items.length === 0 && legacy?.provider === 'fleet') {
    return [{ ...legacy, identifier: legacy.fleetKey }]
  }
  return items
}

async function syncItem(
  item: WorkspaceAttachment,
  target: WorkspaceStatusDefinition
): Promise<'updated' | 'skipped'> {
  const identity = item.taskSourceContext?.providerIdentity
  const runtimeTarget = ipcOrRuntimeTargetForHostId(item.taskSourceContext?.hostId) ?? {
    kind: 'local' as const
  }
  const client = fleetTrackersClient(runtimeTarget)
  let ref = refFromFleetTaskUri(item.url)
  if (!ref && identity?.provider === 'fleet' && identity.sourceId && item.identifier) {
    const adapter = identity.adapter
    if (!isTrackerAdapterId(adapter)) {
      return 'skipped'
    }
    // Web links (Asana) carry no task id; find the task by its key.
    const page = await client.search(adapter, {
      sourceId: identity.sourceId,
      text: item.identifier,
      limit: 20
    })
    ref = page.tasks.find((task) => task.key === item.identifier)?.ref ?? null
  }
  if (!ref) {
    return 'skipped'
  }
  const [task, fields] = await Promise.all([
    client.get(ref),
    client.fields(ref.adapter, ref.sourceId)
  ])
  const status = matchTaskStatus(target, fields.statuses)
  if (!status || task.status?.id === status.id) {
    return 'skipped'
  }
  await client.update(ref, { statusId: status.id })
  return 'updated'
}

/** Runs after Orca's own (Linear) sync for the same move; failures show one toast. */
export function syncFleetTasksForBoardMove(
  worktrees: readonly (Worktree | undefined)[],
  target: WorkspaceStatusDefinition
): void {
  const items = worktrees.flatMap((worktree) => (worktree ? linkedFleetItems(worktree) : []))
  if (items.length === 0) {
    return
  }
  void Promise.allSettled(items.map((item) => syncItem(item, target))).then((results) => {
    const failed = results.filter((result) => result.status === 'rejected')
    if (failed.length > 0) {
      const first = failed[0]
      toast.error('Could not move the linked task', {
        description: first.status === 'rejected' ? errorText(first.reason) : undefined
      })
    }
  })
}
