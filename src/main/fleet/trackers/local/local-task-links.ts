// Forca fork: the task links a Local task holds: what it waits on and where it came from
// (fleet/plans/task-projects.md, fleet/plans/work-tracking.md).
import {
  fleetTaskUri,
  type FleetTaskRef,
  type TaskPatch,
  type WaitsOnTask
} from '../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../shared/fleet/trackers/fleet-task-status-match'
import { TrackerUserError } from '../tracker-adapter'
import type { LocalTask } from './local-task-model'

const MAX_WAITS_ON = 20

export /** What each waited-on link points to, by link. */
type WaitsLookup = Map<string, WaitsOnTask>

export function linkedTask(link: string, waits: WaitsLookup): WaitsOnTask {
  return (
    waits.get(link) ?? {
      ref: refFromFleetTaskUri(link) ?? { adapter: 'local', sourceId: '', id: link },
      key: null,
      title: null,
      done: null
    }
  )
}

/** Distinct links, never the task itself. */
export function waitsOnLinks(self: string, refs: NonNullable<TaskPatch['waitsOn']>): string[] {
  const links = [...new Set(refs.map(fleetTaskUri))].filter((link) => link !== self)
  if (links.length > MAX_WAITS_ON) {
    throw new TrackerUserError(`A task can wait on at most ${MAX_WAITS_ON} tasks.`)
  }
  return links
}

export function fromLink(self: string, ref: FleetTaskRef | null): string | null {
  const link = ref ? fleetTaskUri(ref) : null
  if (link === self) {
    throw new TrackerUserError('A task cannot come from itself.')
  }
  return link
}

/** Every task link a task holds: what it waits on and where it came from. */
export function linksOf(task: LocalTask): string[] {
  return task.from ? [...task.waitsOn, task.from] : task.waitsOn
}
