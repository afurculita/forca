// Forca fork: which status a task moves to as its workspace's work moves (fleet/plans/task-projects.md).
import type { TaskStatus } from './tracker-types'

/** Work events, in the order they normally happen. */
export const WORK_EVENTS = ['started', 'review', 'done'] as const
export type WorkEvent = (typeof WORK_EVENTS)[number]

const squash = (label: string) => label.toLowerCase().replace(/[^a-z0-9]/g, '')
const isReview = (status: TaskStatus) => /review/i.test(status.label) || status.id === 'review'
const isBacklog = (status: TaskStatus) => /backlog|icebox/i.test(status.label)

/**
 * How far along a status is: backlog 0, to do 1, in progress 2, in review 3, done 4.
 * A task only ever moves to a higher rank on its own.
 */
export function statusRank(status: TaskStatus | null): number {
  if (!status) {
    return -1
  }
  if (status.category === 'done') {
    return 4
  }
  if (status.category === 'doing') {
    return isReview(status) ? 3 : 2
  }
  return isBacklog(status) ? 0 : 1
}

/** The tracker's status for an event, or null when it has none (an Asana board with no review). */
export function statusForEvent(
  event: WorkEvent,
  statuses: readonly TaskStatus[]
): TaskStatus | null {
  switch (event) {
    case 'started':
      return (
        statuses.find((s) => squash(s.label) === 'inprogress') ??
        statuses.find((s) => s.category === 'doing' && !isReview(s)) ??
        null
      )
    case 'review':
      return statuses.find((s) => s.category !== 'done' && isReview(s)) ?? null
    case 'done':
      return (
        statuses.find((s) => s.category === 'done' && squash(s.label) === 'done') ??
        statuses.find((s) => s.category === 'done') ??
        null
      )
  }
}

/** The status to move to, only when it is further along than the current one. */
export function autoStatusMove(
  event: WorkEvent,
  current: TaskStatus | null,
  statuses: readonly TaskStatus[]
): TaskStatus | null {
  const next = statusForEvent(event, statuses)
  return next && statusRank(next) > statusRank(current) ? next : null
}

/** The furthest event in a list, which is the only one worth acting on. */
export function furthestEvent(events: readonly WorkEvent[]): WorkEvent | null {
  return WORK_EVENTS.toReversed().find((event) => events.includes(event)) ?? null
}
