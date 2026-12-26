import {
  chatIds,
  structuredFields,
  taskLinks,
  type LocalComment,
  type LocalTask
} from './local-task-model'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  normalizeTaskActor,
  normalizeTaskEvents
} from '../../../../shared/fleet/trackers/task-history'

// Front matter values are JSON (a YAML subset), so agents and editors can read and write them.
// Unquoted text is accepted on read so people can type `status: doing` by hand.
const FRONT_MATTER_KEYS = [
  'id',
  'title',
  'status',
  'assignee',
  'labels',
  'priority',
  'due',
  'goal',
  'blocked',
  'waits_on',
  'from',
  'chats',
  'created',
  'updated',
  'done_at',
  'decision',
  'check',
  'history'
] as const

const COMMENTS_MARKER = '<!-- orca:comments -->'
const COMMENT_PREFIX = '<!-- orca:comment '
const COMMENT_SUFFIX = ' -->'

// A literal marker in text is written escaped, so text can never start a comment or the list.
function escapeMarkers(text: string): string {
  return text.replace(/<!-- orca(\\*):/g, '<!-- orca\\$1:')
}

function unescapeMarkers(text: string): string {
  return text.replace(/<!-- orca\\(\\*):/g, '<!-- orca$1:')
}

/** JSON with `<` and `>` escaped, so a value can never close the HTML comment it sits in. */
function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
}

export function serializeLocalTaskMarkdown(task: LocalTask): string {
  const values: Record<(typeof FRONT_MATTER_KEYS)[number], unknown> = {
    id: task.id,
    title: task.title,
    status: task.status,
    assignee: task.assignee,
    labels: task.labels,
    priority: task.priority,
    due: task.due,
    goal: task.goal,
    blocked: task.blocked,
    waits_on: task.waitsOn,
    from: task.from,
    chats: task.chats,
    created: task.createdAt,
    updated: task.updatedAt,
    done_at: task.doneAt,
    decision: task.decision,
    check: task.check,
    history: task.history.length ? task.history : undefined
  }
  // Fields a task does not have stay out of the file, so old task files keep their lines.
  const present = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined))
  return serializeNotesFile(present, task.description, task.comments)
}

/**
 * A file with JSON front matter, a text body and dated notes. Tasks keep their comments in it;
 * goals keep their log (src/main/fleet/trackers/goals/goal-files.ts).
 */
export function serializeNotesFile(
  front: Record<string, unknown>,
  description: string,
  notes: readonly LocalComment[]
): string {
  const lines = ['---', ...Object.entries(front).map(([key, v]) => `${key}: ${JSON.stringify(v)}`)]
  lines.push('---', '')
  let body = `${lines.join('\n')}${escapeMarkers(description.replace(/\s+$/, ''))}\n`
  if (notes.length > 0) {
    body += `\n${COMMENTS_MARKER}\n`
    for (const note of notes) {
      const meta = safeJson({
        id: note.id,
        author: note.author,
        at: note.createdAt,
        ...(note.actor ? { actor: note.actor } : {})
      })
      body += `\n${COMMENT_PREFIX}${meta}${COMMENT_SUFFIX}\n${escapeMarkers(note.body.replace(/\s+$/, ''))}\n`
    }
  }
  return body
}

function parseValue(raw: string): unknown {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  try {
    return JSON.parse(trimmed)
  } catch {
    return trimmed
  }
}

function asString(value: unknown): string | null {
  if (typeof value === 'string') {
    return value.trim() ? value : null
  }
  if (typeof value === 'number') {
    return String(value)
  }
  return null
}

function asLabels(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(asString).filter((label): label is string => label !== null)
  }
  const single = asString(value)
  return single
    ? single
        .split(',')
        .map((label) => label.trim())
        .filter(Boolean)
    : []
}

/** Reads a file written by `serializeNotesFile`; people may edit it by hand. */
export function parseNotesFile(text: string): {
  front: Record<string, unknown>
  description: string
  notes: LocalComment[]
} {
  const normalized = text.replace(/\r\n/g, '\n')
  const front: Record<string, unknown> = {}
  let rest = normalized
  if (normalized.startsWith('---\n')) {
    const end = normalized.indexOf('\n---', 4)
    if (end !== -1) {
      for (const line of normalized.slice(4, end).split('\n')) {
        const colon = line.indexOf(':')
        if (colon > 0) {
          front[line.slice(0, colon).trim()] = parseValue(line.slice(colon + 1))
        }
      }
      const afterFence = normalized.indexOf('\n', end + 4)
      rest = afterFence !== -1 ? normalized.slice(afterFence + 1) : ''
    }
  }
  const markerAt = rest.indexOf(COMMENTS_MARKER)
  const description = unescapeMarkers(
    (markerAt !== -1 ? rest.slice(0, markerAt) : rest).replace(/^\n+|\s+$/g, '')
  )
  const notes = markerAt !== -1 ? parseComments(rest.slice(markerAt + COMMENTS_MARKER.length)) : []
  return { front, description, notes }
}

/** Parses a task file. `fallbackId` comes from the file name when front matter has no id. */
export function parseLocalTaskMarkdown(text: string, fallbackId: number): LocalTask {
  const { front, description, notes: comments } = parseNotesFile(text)
  const id = typeof front.id === 'number' && Number.isInteger(front.id) ? front.id : fallbackId
  const now = new Date(0).toISOString()
  return {
    id,
    title: asString(front.title) ?? `Task ${id}`,
    description,
    status: asString(front.status) ?? 'todo',
    assignee: asString(front.assignee),
    labels: asLabels(front.labels),
    priority: asString(front.priority),
    due: asString(front.due),
    createdAt: asString(front.created) ?? now,
    updatedAt: asString(front.updated) ?? asString(front.created) ?? now,
    doneAt: asString(front.done_at),
    comments,
    goal: asString(front.goal),
    blocked: asString(front.blocked),
    waitsOn: taskLinks(front.waits_on),
    from: asString(front.from),
    chats: chatIds(front.chats),
    history: normalizeTaskEvents(front.history),
    ...structuredFields(front.decision, front.check)
  }
}

function parseComments(text: string): LocalComment[] {
  const comments: LocalComment[] = []
  const parts = text.split(COMMENT_PREFIX).slice(1)
  for (const part of parts) {
    const close = part.indexOf(COMMENT_SUFFIX)
    if (close === -1) {
      continue
    }
    let meta: Record<string, unknown> | null
    try {
      meta = jsonRecord(JSON.parse(part.slice(0, close)))
    } catch {
      continue
    }
    if (!meta) {
      continue
    }
    const actor = normalizeTaskActor(meta.actor)
    comments.push({
      id: asString(meta.id) ?? String(comments.length + 1),
      author: asString(meta.author) ?? 'unknown',
      createdAt: asString(meta.at) ?? new Date(0).toISOString(),
      body: unescapeMarkers(part.slice(close + COMMENT_SUFFIX.length).replace(/^\n+|\s+$/g, '')),
      ...(actor ? { actor } : {})
    })
  }
  return comments
}

export function localTaskFileName(task: Pick<LocalTask, 'id' | 'title'>): string {
  const slug = task.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return `${task.id}${slug ? `-${slug}` : ''}.md`
}

/** The id in a task file name (`12-fix-login.md` → 12), or null for other files. */
export function localTaskIdFromFileName(name: string): number | null {
  const match = /^(\d+)(?:-[^/\\]*)?\.md$/.exec(name)
  return match ? Number(match[1]) : null
}
