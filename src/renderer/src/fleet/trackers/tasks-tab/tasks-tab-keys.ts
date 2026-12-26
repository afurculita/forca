// Forca fork (FOR-543): a task page's key: a task key like FOR-12 when the task has one, else its
// forca-task:/// link (Asana and Custom tasks have none).
import { refOfTaskKey } from '../../forca-url/forca-url-tasks'
import { parseTaskKey } from '../../../../../shared/fleet/trackers/task-keys'
import { refFromFleetTaskUri } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import {
  fleetTaskUri,
  type FleetTaskRef,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'

export function taskPageKey(task: Pick<FleetTaskSummary, 'key' | 'ref'>): string {
  return task.key && parseTaskKey(task.key) ? task.key : fleetTaskUri(task.ref)
}

/** True for a key a forca://tasks/<key> address can carry. */
export function isAddressKey(key: string): boolean {
  return parseTaskKey(key) !== null
}

/** The task a page key names; null when no project has it. */
export async function refOfTaskPageKey(key: string): Promise<FleetTaskRef | null> {
  return refFromFleetTaskUri(key) ?? (await refOfTaskKey(key).catch(() => null))
}
