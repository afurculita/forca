import { runProcess } from '@orca/process-host'
import type {
  CustomTrackerConfig,
  FleetTask,
  FleetTaskSummary,
  TaskComment,
  TaskPerson,
  TaskStatus,
  TaskStatusCategory,
  TrackerAdapterId,
  TrackerCapability,
  TrackerFields,
  TrackerSource
} from '../../../../shared/fleet/trackers/tracker-types'
import { customAdapterId } from '../../../../shared/fleet/trackers/tracker-types'
import { jsonRecord as record } from '../../../../shared/fleet/trackers/json-record'
import { TrackerUserError, type TrackerAdapter } from '../tracker-adapter'

/**
 * Talks to a user's script: one process per request, `{"protocol":1,"method","params"}` on stdin,
 * one JSON object on stdout: `{"result": ...}` or `{"error": "message"}`.
 * Protocol doc and an example script: examples/fleet-tracker/.
 */
const TIMEOUT_MS = 30_000
const MAX_OUTPUT = 10 * 1024 * 1024
const DESCRIBE_TTL_MS = 60_000
const KNOWN_CAPABILITIES: TrackerCapability[] = [
  'search',
  'get',
  'update',
  'create',
  'comments',
  'addComment',
  'fields'
]

export async function runTrackerCommand(
  config: CustomTrackerConfig,
  method: string,
  params: unknown
): Promise<unknown> {
  let result: Awaited<ReturnType<typeof runProcess>>
  try {
    result = await runProcess({
      program: config.command,
      args: config.args,
      cwd: config.cwd ?? undefined,
      env: { ...process.env, ...config.env },
      input: JSON.stringify({ protocol: 1, method, params }),
      timeoutMs: TIMEOUT_MS,
      maxOutputBytes: MAX_OUTPUT,
      killOnOutputLimit: true
    })
  } catch (error) {
    throw new TrackerUserError(`Could not run ${config.name}: ${errorMessage(error)}`)
  }
  if (result.timedOut) {
    throw new TrackerUserError(`${config.name} did not answer within 30 seconds.`)
  }
  if (result.outputTruncated) {
    throw new TrackerUserError(`${config.name} answered with more than 10 MB.`)
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    const detail =
      result.stderr.trim().slice(-1000) ||
      result.stdout.trim().slice(0, 500) ||
      `exit code ${result.code}`
    throw new TrackerUserError(`${config.name} did not answer with JSON: ${detail}`)
  }
  const answer = record(parsed)
  if (typeof answer?.error === 'string') {
    throw new TrackerUserError(`${config.name}: ${answer.error}`)
  }
  return answer?.result
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function str(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value
  }
  return typeof value === 'number' ? String(value) : null
}

function category(value: unknown): TaskStatusCategory {
  return value === 'doing' || value === 'done' ? value : 'todo'
}

function status(value: unknown): TaskStatus | null {
  if (typeof value === 'string') {
    return { id: value, label: value, category: 'todo' }
  }
  const v = record(value)
  if (!v) {
    return null
  }
  const id = str(v.id)
  return id ? { id, label: str(v.label) ?? id, category: category(v.category) } : null
}

function person(value: unknown): TaskPerson | null {
  if (typeof value === 'string' && value.trim()) {
    return { id: value, name: value }
  }
  const v = record(value)
  if (!v) {
    return null
  }
  const id = str(v.id)
  return id ? { id, name: str(v.name) ?? id } : null
}

function list<T>(value: unknown, map: (entry: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(map).filter((entry): entry is T => entry !== null) : []
}

function task(adapter: TrackerAdapterId, sourceId: string, value: unknown): FleetTask | null {
  const v = record(value)
  if (!v) {
    return null
  }
  const id = str(v.id)
  const title = str(v.title)
  if (!id || !title) {
    return null
  }
  return {
    ref: { adapter, sourceId, id },
    key: str(v.key) ?? id,
    title,
    descriptionMarkdown: str(v.description) ?? '',
    status: status(v.status),
    assignee: person(v.assignee),
    labels: list(v.labels, str),
    priority: str(v.priority),
    due: str(v.due),
    url: str(v.url),
    createdAt: str(v.createdAt),
    updatedAt: str(v.updatedAt)
  }
}

function summary(
  adapter: TrackerAdapterId,
  sourceId: string,
  value: unknown
): FleetTaskSummary | null {
  const full = task(adapter, sourceId, value)
  if (!full) {
    return null
  }
  const { descriptionMarkdown: _description, ...rest } = full
  return rest
}

function requireTask(adapter: TrackerAdapterId, sourceId: string, value: unknown): FleetTask {
  const parsed = task(adapter, sourceId, value)
  if (!parsed) {
    throw new TrackerUserError(
      'The script answered without a task (it needs at least id and title).'
    )
  }
  return parsed
}

function comment(value: unknown): TaskComment | null {
  const v = record(value)
  if (!v) {
    return null
  }
  const id = str(v.id)
  const body = str(v.body)
  return id && body
    ? {
        id,
        author: str(v.author) ?? 'unknown',
        bodyMarkdown: body,
        createdAt: str(v.createdAt) ?? ''
      }
    : null
}

export function createCommandAdapter(config: CustomTrackerConfig): TrackerAdapter {
  const id = customAdapterId(config.id)
  let described: { at: number; label: string; capabilities: TrackerCapability[] } | null = null
  const call = (method: string, params: unknown) => runTrackerCommand(config, method, params)

  const describe = async () => {
    if (described && Date.now() - described.at < DESCRIBE_TTL_MS) {
      return { id, label: described.label, capabilities: described.capabilities }
    }
    const listed = record(await call('describe', {}))?.capabilities
    const capabilities: TrackerCapability[] = Array.isArray(listed)
      ? KNOWN_CAPABILITIES.filter((c) => listed.includes(c))
      : ['search', 'get']
    described = { at: Date.now(), label: config.name, capabilities }
    return { id, label: config.name, capabilities }
  }

  const requireCapability = async (capability: TrackerCapability): Promise<void> => {
    if (!(await describe()).capabilities.includes(capability)) {
      throw new TrackerUserError(`${config.name} does not support "${capability}".`)
    }
  }

  return {
    describe,
    status: async () => {
      try {
        const description = await describe()
        return {
          id,
          label: config.name,
          connected: true,
          accountLabel: null,
          error: null,
          capabilities: description.capabilities
        }
      } catch (error) {
        described = null
        return {
          id,
          label: config.name,
          connected: false,
          accountLabel: null,
          error: error instanceof Error ? error.message : String(error),
          capabilities: []
        }
      }
    },
    sources: async () => {
      const result = await call('sources', {})
      const sources = list<TrackerSource>(result, (entry) => {
        const e = record(entry)
        if (!e) {
          return null
        }
        const sourceId = str(e.id)
        return sourceId
          ? { id: sourceId, label: str(e.label) ?? sourceId, group: str(e.group) }
          : null
      })
      return sources.length > 0 ? sources : [{ id: 'default', label: config.name, group: null }]
    },
    search: async (query) => {
      await requireCapability('search')
      const result = record(await call('search', query))
      return {
        tasks: list(result?.tasks, (entry) => summary(id, query.sourceId, entry)),
        nextCursor: str(result?.nextCursor)
      }
    },
    get: async (sourceId, taskId) => {
      await requireCapability('get')
      return requireTask(id, sourceId, await call('get', { sourceId, id: taskId }))
    },
    update: async (sourceId, taskId, patch) => {
      await requireCapability('update')
      return requireTask(id, sourceId, await call('update', { sourceId, id: taskId, patch }))
    },
    create: async (input) => {
      await requireCapability('create')
      return requireTask(id, input.sourceId, await call('create', input))
    },
    comments: async (sourceId, taskId) => {
      await requireCapability('comments')
      return list(await call('comments', { sourceId, id: taskId }), comment)
    },
    addComment: async (sourceId, taskId, bodyMarkdown) => {
      await requireCapability('addComment')
      const added = comment(await call('addComment', { sourceId, id: taskId, body: bodyMarkdown }))
      if (!added) {
        throw new TrackerUserError('The script answered without the new comment.')
      }
      return added
    },
    fields: async (sourceId): Promise<TrackerFields> => {
      await requireCapability('fields')
      const result = record(await call('fields', { sourceId }))
      return {
        statuses: list(result?.statuses, status),
        people: list(result?.people, person),
        labels: list(result?.labels, str),
        priorities: list(result?.priorities, str)
      }
    }
  }
}
