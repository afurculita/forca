import { userInfo } from 'node:os'
import type { Repo } from '../../../../shared/repository/repo-types'
import type {
  FleetTask,
  FleetTaskSummary,
  LocalStoreKind,
  TaskComment,
  TaskPatch,
  TaskQuery,
  TrackerCapability
} from '../../../../shared/fleet/trackers/tracker-types'
import { TrackerUserError, type TrackerAdapter } from '../tracker-adapter'
import { readTrackersConfig } from '../tracker-config-store'
import { getRepoRoutingConnectionId } from '../../../../shared/execution-host/execution-host'
import {
  DEFAULT_LOCAL_PRIORITIES,
  DEFAULT_LOCAL_STATUSES,
  type LocalTask
} from './local-task-model'
import { appDataTaskStore, repoTaskStore, type LocalTaskStore } from './local-task-stores'
import { pageOf, matchesQuery } from '../tracker-query'

const CAPABILITIES: TrackerCapability[] = [
  'search',
  'get',
  'update',
  'create',
  'comments',
  'addComment',
  'fields'
]

/** Only a repo whose files live on this host can keep tasks in its own folder. */
export function canUseRepoStore(repo: Repo): boolean {
  return !getRepoRoutingConnectionId(repo)
}

export async function localStoreKindFor(repo: Repo): Promise<LocalStoreKind> {
  const kind = (await readTrackersConfig()).localStores[repo.id] ?? 'app'
  return kind === 'repo' && canUseRepoStore(repo) ? 'repo' : 'app'
}

function author(): string {
  try {
    return userInfo().username || 'me'
  } catch {
    return 'me'
  }
}

function statusOf(id: string) {
  return (
    DEFAULT_LOCAL_STATUSES.find((status) => status.id === id) ?? {
      id,
      label: id,
      category: 'todo' as const
    }
  )
}

function toSummary(repoId: string, task: LocalTask): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: repoId, id: String(task.id) },
    key: `LOCAL-${task.id}`,
    title: task.title,
    status: statusOf(task.status),
    assignee: task.assignee ? { id: task.assignee, name: task.assignee } : null,
    labels: task.labels,
    priority: task.priority,
    due: task.due,
    url: null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  }
}

function toTask(repoId: string, task: LocalTask): FleetTask {
  return { ...toSummary(repoId, task), descriptionMarkdown: task.description }
}

function toComment(comment: LocalTask['comments'][number]): TaskComment {
  return {
    id: comment.id,
    author: comment.author,
    bodyMarkdown: comment.body,
    createdAt: comment.createdAt
  }
}

function applyPatch(task: LocalTask, patch: TaskPatch, now: string): LocalTask {
  return {
    ...task,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.descriptionMarkdown !== undefined ? { description: patch.descriptionMarkdown } : {}),
    ...(patch.statusId !== undefined ? { status: patch.statusId } : {}),
    ...(patch.assigneeId !== undefined ? { assignee: patch.assigneeId } : {}),
    ...(patch.labels !== undefined ? { labels: patch.labels } : {}),
    ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
    ...(patch.due !== undefined ? { due: patch.due } : {}),
    updatedAt: now
  }
}

export function createLocalAdapter(listRepos: () => Repo[]): TrackerAdapter {
  const repoFor = (repoId: string): Repo => {
    const repo = listRepos().find((candidate) => candidate.id === repoId)
    if (!repo) {
      throw new TrackerUserError('That project is not in Orca on this host anymore.')
    }
    return repo
  }
  const storeFor = async (repoId: string): Promise<LocalTaskStore> => {
    const repo = repoFor(repoId)
    return (await localStoreKindFor(repo)) === 'repo'
      ? repoTaskStore(repo.path)
      : appDataTaskStore(repo.id)
  }
  const findTask = (tasks: LocalTask[], id: string): LocalTask => {
    const task = tasks.find((candidate) => String(candidate.id) === id)
    if (!task) {
      throw new TrackerUserError(`Task LOCAL-${id} was not found.`)
    }
    return task
  }

  return {
    describe: async () => ({ id: 'local', label: 'Local', capabilities: CAPABILITIES }),
    status: async () => ({
      id: 'local',
      label: 'Local',
      connected: true,
      accountLabel: null,
      error: null,
      capabilities: CAPABILITIES
    }),
    sources: async () =>
      Promise.all(
        listRepos().map(async (repo) => ({
          id: repo.id,
          label: repo.displayName,
          group:
            (await localStoreKindFor(repo)) === 'repo' ? 'In the repo (.orca/tasks)' : 'App data'
        }))
      ),
    search: async (query: TaskQuery) => {
      const tasks = await (await storeFor(query.sourceId)).list()
      const summaries = tasks
        .filter((task) => matchesQuery(toSummary(query.sourceId, task), query, task.description))
        .map((task) => toSummary(query.sourceId, task))
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
      return pageOf(summaries, query)
    },
    get: async (sourceId, id) =>
      toTask(sourceId, findTask(await (await storeFor(sourceId)).list(), id)),
    update: async (sourceId, id, patch) =>
      (await storeFor(sourceId)).write((tasks) => {
        const save = applyPatch(findTask(tasks, id), patch, new Date().toISOString())
        return { save, result: toTask(sourceId, save) }
      }),
    create: async (input) =>
      (await storeFor(input.sourceId)).write((tasks) => {
        const now = new Date().toISOString()
        const id = tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1
        const blank: LocalTask = {
          id,
          title: input.title,
          description: '',
          status: 'todo',
          assignee: null,
          labels: [],
          priority: null,
          due: null,
          createdAt: now,
          updatedAt: now,
          comments: []
        }
        const save = applyPatch(blank, input, now)
        return { save, result: toTask(input.sourceId, save) }
      }),
    comments: async (sourceId, id) =>
      findTask(await (await storeFor(sourceId)).list(), id).comments.map(toComment),
    addComment: async (sourceId, id, bodyMarkdown) =>
      (await storeFor(sourceId)).write((tasks) => {
        const task = findTask(tasks, id)
        const now = new Date().toISOString()
        const comment = {
          id: `c${task.comments.length + 1}-${Date.now().toString(36)}`,
          author: author(),
          body: bodyMarkdown,
          createdAt: now
        }
        return {
          save: { ...task, comments: [...task.comments, comment], updatedAt: now },
          result: toComment(comment)
        }
      }),
    fields: async (sourceId) => {
      const tasks = await (await storeFor(sourceId)).list()
      const people = new Set<string>([author()])
      const labels = new Set<string>()
      for (const task of tasks) {
        if (task.assignee) {
          people.add(task.assignee)
        }
        task.labels.forEach((label) => labels.add(label))
      }
      return {
        statuses: DEFAULT_LOCAL_STATUSES,
        people: [...people].sort().map((name) => ({ id: name, name })),
        labels: [...labels].sort(),
        priorities: DEFAULT_LOCAL_PRIORITIES
      }
    }
  }
}
