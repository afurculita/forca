// Forca fork: a bot's Forca tasks, grouped for its home's Tasks section
// (fleet/plans/tasks-redesign.md, "In bots").
import { RECENT_DONE_DAYS } from './overview-types'
import type { FleetTaskSummary } from './tracker-types'
import { isOpenTask, workKind } from './work-kinds'

export type BotTaskGroups = {
  working: FleetTaskSummary[]
  needsYou: FleetTaskSummary[]
  done: FleetTaskSummary[]
}

const DAY_MS = 86_400_000

const byRecent = (a: FleetTaskSummary, b: FleetTaskSummary) =>
  (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

/** A task one of these chats is linked to: open, or done in the last week. */
export function isBotTask(
  task: FleetTaskSummary,
  sessionIds: ReadonlySet<string>,
  nowMs: number
): boolean {
  if (!(task.planning?.chats ?? []).some((id) => sessionIds.has(id))) {
    return false
  }
  if (isOpenTask(task)) {
    return true
  }
  const closed = Date.parse(task.doneAt ?? task.updatedAt ?? '')
  return Number.isFinite(closed) && nowMs - closed <= RECENT_DONE_DAYS * DAY_MS
}

/** Decisions, checks and blocked tasks wait on you; other open tasks are the bot's work. */
export function botTaskGroups(tasks: readonly FleetTaskSummary[]): BotTaskGroups {
  const groups: BotTaskGroups = { working: [], needsYou: [], done: [] }
  for (const task of tasks) {
    const kind = workKind(task)
    if (!isOpenTask(task)) {
      groups.done.push(task)
    } else if (kind === 'decision' || kind === 'verify' || task.planning?.blocked) {
      groups.needsYou.push(task)
    } else {
      groups.working.push(task)
    }
  }
  groups.working.sort(byRecent)
  groups.needsYou.sort(byRecent)
  groups.done.sort(byRecent)
  return groups
}
