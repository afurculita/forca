import type { WorkspaceStatusDefinition } from '../../worktree/types'
import {
  isTrackerAdapterId,
  type FleetTaskRef,
  type TaskStatus,
  type TaskStatusCategory
} from './tracker-types'

// Written by fleetTaskUri in tracker-types.ts.
const URI_PREFIX = 'forca-task:///'

/** The task a `forca-task:///adapter/source/id` link names, or null for web links. */
export function refFromFleetTaskUri(url: string | undefined): FleetTaskRef | null {
  if (!url?.startsWith(URI_PREFIX)) {
    return null
  }
  const parts = url.slice(URI_PREFIX.length).split('/').map(decodeURIComponent)
  const [adapter, sourceId, id] = parts
  return parts.length === 3 && isTrackerAdapterId(adapter) && sourceId && id
    ? { adapter, sourceId, id }
    : null
}

function squash(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Workspace board columns have no categories; read one from the id and label. */
function categoryOf(status: WorkspaceStatusDefinition): TaskStatusCategory {
  const text = `${status.id} ${status.label}`.toLowerCase()
  if (/complete|done|closed|shipped/.test(text)) {
    return 'done'
  }
  if (/progress|review|doing|active|started/.test(text)) {
    return 'doing'
  }
  return 'todo'
}

/** Same name first ("Todo" matches "To do"), then the first status of the same category. */
export function matchTaskStatus(
  target: WorkspaceStatusDefinition,
  statuses: readonly TaskStatus[]
): TaskStatus | null {
  const name = squash(target.label)
  return (
    statuses.find((status) => squash(status.label) === name) ??
    statuses.find((status) => status.category === categoryOf(target)) ??
    null
  )
}
