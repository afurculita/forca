// Forca fork: a project's history by day for the Tasks Activity view
// (fleet/plans/tasks-redesign.md, "Activity").
import type { FleetTaskRef } from './tracker-types'
import type { TidyReceipt } from './tidy-types'

/** Who did something: the person, or an agent with its chat. Matches the task history's actor. */
export type ActivityActor = { kind: string; agent?: string | null; chatId?: string | null }

/** A task history event, read loosely: the field is optional and newer builds add kinds. */
export type ActivityTaskEvent = {
  at: string
  kind: string
  actor: ActivityActor | null
  /** Anything else the event holds (status moved to, the answer), as saved. */
  detail: Record<string, unknown>
}

type TaskOf = { ref: FleetTaskRef; key: string; title: string }

export type ActivityItem =
  | {
      kind: 'commit'
      at: string
      hash: string
      shortHash: string
      subject: string
      author: string
      added: number
      removed: number
      /** The task keys its `Task:` lines name. */
      taskKeys: string[]
      branch: string | null
    }
  | { kind: 'goal-log'; at: string; goalId: string; goalName: string; author: string; body: string }
  | { kind: 'tidy'; at: string; receipt: TidyReceipt }
  | { kind: 'task-event'; at: string; event: ActivityTaskEvent; task: TaskOf }
  /** Tasks with no history yet: when they were made and closed. */
  | { kind: 'task-created' | 'task-done'; at: string; task: TaskOf }

export type ActivityDay = {
  /** YYYY-MM-DD in the asked time zone. */
  day: string
  /** Newest first. */
  items: ActivityItem[]
}

export type ProjectActivity = {
  projectId: string
  since: string
  until: string
  /** Newest day first; days with nothing are left out. */
  days: ActivityDay[]
  /** Why commits are missing, such as a project on another computer. */
  commitsNote: string | null
}

/** The day an ISO time falls on, `offsetMinutes` east of UTC. */
export function activityDay(at: string, offsetMinutes: number): string | null {
  const ms = Date.parse(at)
  return Number.isFinite(ms)
    ? new Date(ms + offsetMinutes * 60_000).toISOString().slice(0, 10)
    : null
}

/** Items grouped by day, newest day and item first. */
export function groupActivityByDay(
  items: readonly ActivityItem[],
  offsetMinutes: number
): ActivityDay[] {
  const days = new Map<string, ActivityItem[]>()
  const sorted = [...items].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  for (const item of sorted) {
    const day = activityDay(item.at, offsetMinutes)
    if (day) {
      const list = days.get(day) ?? []
      list.push(item)
      days.set(day, list)
    }
  }
  return [...days].map(([day, list]) => ({ day, items: list }))
}
