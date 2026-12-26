// Forca fork (FOR-547): the Activity feed's rows from a project's history by day: commits grouped
// per task, tasks made together in one row, and status moves that only echo another event dropped.
import type {
  ActivityDay,
  ActivityItem,
  ActivityTaskEvent
} from '../../../../../../shared/fleet/trackers/activity-types'
import type { TidyReceipt } from '../../../../../../shared/fleet/trackers/tidy-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import { taskActorOf } from './feed-parts'

type TaskOf = { key: string; title: string }

export type Commit = {
  hash: string
  shortHash: string
  subject: string
  added: number
  removed: number
}

export type ActivityRow =
  | { kind: 'finished'; at: string; task: TaskOf; actor: TaskActor | null; handoff: string | null }
  | {
      kind: 'commits'
      at: string
      taskKey: string | null
      branch: string | null
      commits: Commit[]
    }
  | { kind: 'answered'; at: string; task: TaskOf; actor: TaskActor | null; answer: string }
  | { kind: 'asked'; at: string; task: TaskOf; actor: TaskActor | null }
  | {
      kind: 'check'
      at: string
      task: TaskOf
      actor: TaskActor | null
      passed: boolean
      note: string | null
    }
  | {
      kind: 'follow-up'
      at: string
      task: TaskOf
      actor: TaskActor | null
      child: string
      title: string | null
    }
  | { kind: 'created'; at: string; tasks: TaskOf[]; actor: TaskActor | null }
  | { kind: 'started'; at: string; task: TaskOf; actor: TaskActor | null }
  | { kind: 'status'; at: string; task: TaskOf; actor: TaskActor | null; to: string }
  | { kind: 'tidy'; at: string; receipt: TidyReceipt }
  | { kind: 'note'; at: string; goalId: string; goalName: string; author: string; body: string }

export type ActivityRowDay = { day: string; rows: ActivityRow[] }

export type ActivityFilter = 'all' | 'finished' | 'commits' | 'decisions' | 'you'

const str = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null

/** A status move within this long of another event on the task only echoes it. */
const ECHO_MS = 5_000

function isEcho(event: ActivityTaskEvent, key: string, items: readonly ActivityItem[]): boolean {
  const at = Date.parse(event.at)
  return items.some(
    (item) =>
      item.kind === 'task-event' &&
      item.task.key === key &&
      item.event !== event &&
      item.event.kind !== 'status' &&
      Math.abs(Date.parse(item.event.at) - at) <= ECHO_MS
  )
}

function eventRow(
  item: Extract<ActivityItem, { kind: 'task-event' }>,
  items: readonly ActivityItem[]
): ActivityRow | null {
  const { event, at } = item
  const task = { key: item.task.key, title: item.task.title }
  const actor = taskActorOf(event.actor)
  const detail = event.detail
  switch (event.kind) {
    case 'finished':
      return { kind: 'finished', at, task, actor, handoff: str(detail.handoff) }
    case 'answered':
      return { kind: 'answered', at, task, actor, answer: str(detail.text) ?? '' }
    case 'asked':
      return { kind: 'asked', at, task, actor }
    case 'check-result':
      return {
        kind: 'check',
        at,
        task,
        actor,
        passed: detail.outcome === 'passed',
        note: str(detail.note)
      }
    case 'follow-up': {
      const child = str(detail.child)
      return child ? { kind: 'follow-up', at, task, actor, child, title: str(detail.title) } : null
    }
    case 'created':
      return { kind: 'created', at, tasks: [task], actor }
    case 'started':
      return { kind: 'started', at, task, actor }
    case 'status': {
      const to = str(detail.to)
      return to && !isEcho(event, task.key, items) ? { kind: 'status', at, task, actor, to } : null
    }
    default:
      // Chat links, comments, plan moves and tidy echoes (the tidy receipt shows those).
      return null
  }
}

function sameActor(a: TaskActor | null, b: TaskActor | null): boolean {
  if (!a || !b) {
    return a === b
  }
  return a.type === b.type && (a.type !== 'agent' || (b.type === 'agent' && a.agent === b.agent))
}

/** Tasks made within this long of each other by the same hand are one row. */
const BATCH_MS = 10 * 60_000

function rowsOf(items: readonly ActivityItem[]): ActivityRow[] {
  const rows: ActivityRow[] = []
  const commitRows = new Map<string, Extract<ActivityRow, { kind: 'commits' }>>()
  for (const item of items) {
    if (item.kind === 'commit') {
      const taskKey = item.taskKeys[0] ?? null
      const group = `${taskKey ?? ''}:${item.branch ?? ''}`
      const commit = {
        hash: item.hash,
        shortHash: item.shortHash,
        subject: item.subject,
        added: item.added,
        removed: item.removed
      }
      const row = commitRows.get(group)
      if (row) {
        row.commits.push(commit)
      } else {
        const next = {
          kind: 'commits' as const,
          at: item.at,
          taskKey,
          branch: item.branch,
          commits: [commit]
        }
        commitRows.set(group, next)
        rows.push(next)
      }
      continue
    }
    if (item.kind === 'tidy') {
      rows.push({ kind: 'tidy', at: item.at, receipt: item.receipt })
      continue
    }
    if (item.kind === 'goal-log') {
      rows.push({ ...item, kind: 'note' })
      continue
    }
    if (item.kind !== 'task-event') {
      const task = { key: item.task.key, title: item.task.title }
      rows.push(
        item.kind === 'task-created'
          ? { kind: 'created', at: item.at, tasks: [task], actor: null }
          : { kind: 'finished', at: item.at, task, actor: null, handoff: null }
      )
      continue
    }
    const row = eventRow(item, items)
    if (!row) {
      continue
    }
    const last = rows.at(-1)
    if (
      row.kind === 'created' &&
      last?.kind === 'created' &&
      sameActor(last.actor, row.actor) &&
      Date.parse(last.at) - Date.parse(row.at) <= BATCH_MS
    ) {
      last.tasks.push(...row.tasks)
      continue
    }
    rows.push(row)
  }
  return rows
}

function actorOfRow(row: ActivityRow): TaskActor | null {
  return 'actor' in row ? row.actor : null
}

export function keepsRow(row: ActivityRow, filter: ActivityFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'finished':
      return row.kind === 'finished'
    case 'commits':
      return row.kind === 'commits'
    case 'decisions':
      return row.kind === 'answered' || row.kind === 'asked'
    case 'you':
      return actorOfRow(row)?.type === 'person'
  }
}

/** The feed's rows by day, newest first, kept by the filter; days left empty are dropped. */
export function activityRows(
  days: readonly ActivityDay[],
  filter: ActivityFilter
): ActivityRowDay[] {
  return days
    .map((day) => ({ day: day.day, rows: rowsOf(day.items).filter((r) => keepsRow(r, filter)) }))
    .filter((day) => day.rows.length > 0)
}

export type DaySummary = { phases: number; commits: number; decisions: number }

/** One day's count: phases finished, commits and decisions answered. */
export function daySummary(
  rows: readonly ActivityRow[],
  isPhase: (key: string) => boolean
): DaySummary {
  let phases = 0
  let commits = 0
  let decisions = 0
  for (const row of rows) {
    if (row.kind === 'finished' && isPhase(row.task.key)) {
      phases += 1
    } else if (row.kind === 'commits') {
      commits += row.commits.length
    } else if (row.kind === 'answered') {
      decisions += 1
    }
  }
  return { phases, commits, decisions }
}
