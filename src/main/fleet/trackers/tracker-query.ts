import type {
  FleetTaskSummary,
  TaskPage,
  TaskQuery
} from '../../../shared/fleet/trackers/tracker-types'

const DEFAULT_LIMIT = 50

/** Filters for trackers that hold every task in memory (Local, and Custom scripts without filters). */
export function matchesQuery(
  task: FleetTaskSummary,
  query: TaskQuery,
  description?: string
): boolean {
  if (query.categories?.length && !query.categories.includes(task.status?.category ?? 'todo')) {
    return false
  }
  if (query.statusIds?.length && !query.statusIds.includes(task.status?.id ?? '')) {
    return false
  }
  if (query.assigneeId !== undefined && (task.assignee?.id ?? null) !== query.assigneeId) {
    return false
  }
  if (query.label && !task.labels.includes(query.label)) {
    return false
  }
  if (query.goalId !== undefined && (task.planning?.goalId ?? null) !== query.goalId) {
    return false
  }
  const text = query.text?.trim().toLowerCase()
  if (text) {
    const haystack = `${task.key} ${task.title} ${description ?? ''}`.toLowerCase()
    return haystack.includes(text)
  }
  return true
}

/** Offset paging; the cursor is the next offset as a string. */
export function pageOf(tasks: FleetTaskSummary[], query: TaskQuery): TaskPage {
  const offset = Math.max(0, Number.parseInt(query.cursor ?? '0', 10) || 0)
  const limit = query.limit ?? DEFAULT_LIMIT
  const end = offset + limit
  return { tasks: tasks.slice(offset, end), nextCursor: end < tasks.length ? String(end) : null }
}
