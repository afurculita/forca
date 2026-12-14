// Forca fork: which workspaces link which fleet task (fleet/plans/task-projects.md).
import type { WorkspaceAttachment, Worktree } from '../../../../../shared/worktree/types'
import {
  fleetTaskUri,
  isTrackerAdapterId,
  type FleetTaskRef,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import type { FleetTrackersClient } from '../fleet-trackers-client'

/** A workspace's linked fleet tasks, including the older single-link field. */
export function linkedFleetItems(worktree: Worktree): WorkspaceAttachment[] {
  const items = (worktree.linkedItems ?? []).filter((item) => item.provider === 'fleet')
  const legacy = worktree.linkedWorkItem
  if (items.length === 0 && legacy?.provider === 'fleet') {
    return [{ ...legacy, identifier: legacy.fleetKey }]
  }
  return items
}

/** True when the linked item is this task: same link, or the same forca-task ref. */
export function itemLinksTask(
  item: WorkspaceAttachment,
  task: Pick<FleetTaskSummary, 'ref' | 'url'>
): boolean {
  if (item.url === (task.url ?? fleetTaskUri(task.ref))) {
    return true
  }
  const ref = refFromFleetTaskUri(item.url)
  return !!ref && fleetTaskUri(ref) === fleetTaskUri(task.ref)
}

/** The task a linked item points to. Web links (Asana) carry no id, so the key is searched. */
export async function resolveLinkedTaskRef(
  item: WorkspaceAttachment,
  client: FleetTrackersClient
): Promise<FleetTaskRef | null> {
  const ref = refFromFleetTaskUri(item.url)
  if (ref) {
    return ref
  }
  const identity = item.taskSourceContext?.providerIdentity
  if (identity?.provider !== 'fleet' || !identity.sourceId || !item.identifier) {
    return null
  }
  const adapter = identity.adapter
  if (!isTrackerAdapterId(adapter)) {
    return null
  }
  const page = await client.search(adapter, {
    sourceId: identity.sourceId,
    text: item.identifier,
    limit: 20
  })
  return page.tasks.find((task) => task.key === item.identifier)?.ref ?? null
}
