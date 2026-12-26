import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import type { TaskStatus } from '../../../../shared/fleet/trackers/tracker-types'
import {
  normalizeTaskActor,
  normalizeTaskCheck,
  normalizeTaskDecision,
  normalizeTaskEvents,
  type TaskActor,
  type TaskCheck,
  type TaskDecision,
  type TaskEvent
} from '../../../../shared/fleet/trackers/task-history'

export type LocalComment = {
  id: string
  author: string
  body: string
  createdAt: string
  /** Who wrote it; missing on comments from before it was recorded. */
  actor?: TaskActor
}

export type LocalTask = {
  id: number
  title: string
  description: string
  status: string
  assignee: string | null
  labels: string[]
  priority: string | null
  due: string | null
  createdAt: string
  updatedAt: string
  /** When the task moved into a done-category status; null while it is open. */
  doneAt: string | null
  comments: LocalComment[]
  /** Goal id (fleet/plans/task-projects.md). */
  goal: string | null
  /** The reason, when marked blocked by hand. */
  blocked: string | null
  /** forca-task:/// links of the tasks this one waits on. */
  waitsOn: string[]
  /** forca-task:/// link of the task this one came from (fleet/plans/work-tracking.md). */
  from: string | null
  /** Orca chat session ids that made or changed the task, latest first. */
  chats: string[]
  /** What happened, oldest first (fleet/plans/tasks-redesign.md); empty on old tasks. */
  history: TaskEvent[]
  decision?: TaskDecision
  check?: TaskCheck
}

/** A task keeps its latest chats only. */
export const MAX_TASK_CHATS = 10

/** Chat ids as stored: strings, no repeats, the latest few. */
export function chatIds(value: unknown): string[] {
  const list = Array.isArray(value) ? value : []
  return [...new Set(list.filter((v): v is string => typeof v === 'string' && !!v))].slice(
    0,
    MAX_TASK_CHATS
  )
}

export const DEFAULT_LOCAL_STATUSES: TaskStatus[] = [
  { id: 'backlog', label: 'Backlog', category: 'todo' },
  { id: 'todo', label: 'To do', category: 'todo' },
  { id: 'doing', label: 'In progress', category: 'doing' },
  { id: 'review', label: 'In review', category: 'doing' },
  { id: 'done', label: 'Done', category: 'done' },
  // Closed without doing it: hidden with done work, never offered as the "done" step.
  { id: 'wontdo', label: "Won't do", category: 'done' }
]

export const DEFAULT_LOCAL_PRIORITIES = ['urgent', 'high', 'medium', 'low']

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

/** Task links, as people may write them by hand: a list, or one link. */
export function taskLinks(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value]
  return [...new Set(list.filter((v): v is string => typeof v === 'string' && !!v.trim()))]
}

/** Reads one task from the app data JSON file, which people may edit by hand. */
export function normalizeLocalTask(value: unknown): LocalTask | null {
  const raw = jsonRecord(value)
  if (!raw || typeof raw.id !== 'number' || !Number.isInteger(raw.id) || !text(raw.title)) {
    return null
  }
  const epoch = new Date(0).toISOString()
  const comments = Array.isArray(raw.comments) ? raw.comments : []
  return {
    id: raw.id,
    title: text(raw.title) ?? '',
    description: typeof raw.description === 'string' ? raw.description : '',
    status: text(raw.status) ?? 'todo',
    assignee: text(raw.assignee),
    labels: Array.isArray(raw.labels) ? raw.labels.filter((l) => typeof l === 'string') : [],
    priority: text(raw.priority),
    due: text(raw.due),
    createdAt: text(raw.createdAt) ?? epoch,
    updatedAt: text(raw.updatedAt) ?? text(raw.createdAt) ?? epoch,
    doneAt: text(raw.doneAt),
    goal: text(raw.goal),
    blocked: text(raw.blocked),
    waitsOn: taskLinks(raw.waitsOn),
    from: text(raw.from),
    chats: chatIds(raw.chats),
    history: normalizeTaskEvents(raw.history),
    ...structuredFields(raw.decision, raw.check),
    comments: comments.flatMap((entry) => {
      const c = jsonRecord(entry)
      const id = text(c?.id)
      const body = typeof c?.body === 'string' ? c.body : null
      const actor = normalizeTaskActor(c?.actor)
      return c && id && body !== null
        ? [
            {
              id,
              author: text(c.author) ?? 'unknown',
              body,
              createdAt: text(c.createdAt) ?? epoch,
              ...(actor ? { actor } : {})
            }
          ]
        : []
    })
  }
}

/** The stored decision and check, left out when a task has none. */
export function structuredFields(
  decision: unknown,
  check: unknown
): Pick<LocalTask, 'decision' | 'check'> {
  const d = normalizeTaskDecision(decision)
  const c = normalizeTaskCheck(check)
  return { ...(d ? { decision: d } : {}), ...(c ? { check: c } : {}) }
}
