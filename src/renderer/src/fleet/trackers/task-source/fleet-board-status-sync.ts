// Forca fork: when a workspace moves on Orca's workspace board, move its linked fleet task too.
import { toast } from 'sonner'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import type {
  WorkspaceAttachment,
  WorkspaceStatusDefinition,
  Worktree
} from '../../../../../shared/worktree/types'
import { matchTaskStatus } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import { linkedFleetItems, resolveLinkedTaskRef } from '../work/fleet-task-links'

async function syncItem(
  item: WorkspaceAttachment,
  target: WorkspaceStatusDefinition
): Promise<'updated' | 'skipped'> {
  const runtimeTarget = ipcOrRuntimeTargetForHostId(item.taskSourceContext?.hostId) ?? {
    kind: 'local' as const
  }
  const client = fleetTrackersClient(runtimeTarget)
  const ref = await resolveLinkedTaskRef(item, client)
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
