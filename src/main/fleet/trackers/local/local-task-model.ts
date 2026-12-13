import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import type { TaskStatus } from '../../../../shared/fleet/trackers/tracker-types'

export type LocalComment = {
  id: string
  author: string
  body: string
  createdAt: string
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
  comments: LocalComment[]
}

export const DEFAULT_LOCAL_STATUSES: TaskStatus[] = [
  { id: 'backlog', label: 'Backlog', category: 'todo' },
  { id: 'todo', label: 'To do', category: 'todo' },
  { id: 'doing', label: 'In progress', category: 'doing' },
  { id: 'done', label: 'Done', category: 'done' }
]

export const DEFAULT_LOCAL_PRIORITIES = ['urgent', 'high', 'medium', 'low']

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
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
    comments: comments.flatMap((entry) => {
      const c = jsonRecord(entry)
      const id = text(c?.id)
      const body = typeof c?.body === 'string' ? c.body : null
      return c && id && body !== null
        ? [{ id, author: text(c.author) ?? 'unknown', body, createdAt: text(c.createdAt) ?? epoch }]
        : []
    })
  }
}
