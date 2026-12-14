import { userInfo } from 'node:os'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskSummary,
  type LocalStoreKind,
  type TaskComment,
  type TaskPatch,
  type TaskQuery,
  type TrackerCapability,
  type WaitsOnTask
} from '../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../shared/fleet/trackers/fleet-task-status-match'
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
  'fields',
  'planning'
]

const MAX_WAITS_ON = 20

/** What each waited-on link points to, by link. */
type WaitsLookup = Map<string, WaitsOnTask>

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

function planningOf(task: LocalTask, waits: WaitsLookup): FleetTaskSummary['planning'] {
  const waitsOn = task.waitsOn.map(
    (link): WaitsOnTask =>
      waits.get(link) ?? {
        ref: refFromFleetTaskUri(link) ?? { adapter: 'local', sourceId: '', id: link },
        key: null,
        title: null,
        done: null
      }
  )
  return {
    goalId: task.goal,
    blockedReason: task.blocked,
    waitsOn,
    blocked: task.blocked !== null || waitsOn.some((wait) => wait.done !== true)
  }
}

function toSummary(repoId: string, task: LocalTask, waits: WaitsLookup): FleetTaskSummary {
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
    updatedAt: task.updatedAt,
    planning: planningOf(task, waits)
  }
}

function toTask(repoId: string, task: LocalTask, waits: WaitsLookup): FleetTask {
  return { ...toSummary(repoId, task, waits), descriptionMarkdown: task.description }
}

function toComment(comment: LocalTask['comments'][number]): TaskComment {
  return {
    id: comment.id,
    author: comment.author,
    bodyMarkdown: comment.body,
    createdAt: comment.createdAt
  }
}

function applyPatch(task: LocalTask, patch: TaskPatch, now: string, self: string): LocalTask {
  return {
    ...task,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.descriptionMarkdown !== undefined ? { description: patch.descriptionMarkdown } : {}),
    ...(patch.statusId !== undefined ? { status: patch.statusId } : {}),
    ...(patch.assigneeId !== undefined ? { assignee: patch.assigneeId } : {}),
    ...(patch.labels !== undefined ? { labels: patch.labels } : {}),
    ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
    ...(patch.due !== undefined ? { due: patch.due } : {}),
    ...(patch.goalId !== undefined ? { goal: patch.goalId } : {}),
    ...(patch.blockedReason !== undefined ? { blocked: patch.blockedReason?.trim() || null } : {}),
    ...(patch.waitsOn !== undefined ? { waitsOn: waitsOnLinks(self, patch.waitsOn) } : {}),
    updatedAt: now
  }
}

/** Distinct links, never the task itself. */
function waitsOnLinks(self: string, refs: NonNullable<TaskPatch['waitsOn']>): string[] {
  const links = [...new Set(refs.map(fleetTaskUri))].filter((link) => link !== self)
  if (links.length > MAX_WAITS_ON) {
    throw new TrackerUserError(`A task can wait on at most ${MAX_WAITS_ON} tasks.`)
  }
  return links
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

  /** Looks up the Local tasks that `tasks` wait on; other trackers' tasks stay unknown. */
  const resolveWaits = async (
    sourceId: string,
    own: LocalTask[],
    tasks: LocalTask[]
  ): Promise<WaitsLookup> => {
    const lookup: WaitsLookup = new Map()
    const lists = new Map<string, Promise<LocalTask[] | null>>([[sourceId, Promise.resolve(own)]])
    const listOf = (repoId: string): Promise<LocalTask[] | null> => {
      let list = lists.get(repoId)
      if (!list) {
        list = storeFor(repoId)
          .then((store) => store.list())
          .catch(() => null)
        lists.set(repoId, list)
      }
      return list
    }
    for (const link of new Set(tasks.flatMap((task) => task.waitsOn))) {
      const ref = refFromFleetTaskUri(link)
      if (ref?.adapter !== 'local') {
        continue
      }
      const found = (await listOf(ref.sourceId))?.find((task) => String(task.id) === ref.id)
      lookup.set(link, {
        ref,
        key: found ? `LOCAL-${found.id}` : null,
        title: found?.title ?? null,
        done: found ? statusOf(found.status).category === 'done' : null
      })
    }
    return lookup
  }
  const selfLink = (sourceId: string, id: string | number) =>
    fleetTaskUri({ adapter: 'local', sourceId, id: String(id) })
  /** The saved task, with what it waits on looked up after the write. */
  const fullTask = async (sourceId: string, task: LocalTask): Promise<FleetTask> => {
    const own = task.waitsOn.length ? await (await storeFor(sourceId)).list() : []
    return toTask(sourceId, task, await resolveWaits(sourceId, own, [task]))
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
      const waits = await resolveWaits(query.sourceId, tasks, tasks)
      const summaries = tasks
        .map((task) => ({ task, summary: toSummary(query.sourceId, task, waits) }))
        .filter(({ task, summary }) => matchesQuery(summary, query, task.description))
        .map(({ summary }) => summary)
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
      return pageOf(summaries, query)
    },
    get: async (sourceId, id) => {
      const tasks = await (await storeFor(sourceId)).list()
      const task = findTask(tasks, id)
      return toTask(sourceId, task, await resolveWaits(sourceId, tasks, [task]))
    },
    update: async (sourceId, id, patch) => {
      const saved = await (
        await storeFor(sourceId)
      ).write((tasks) => {
        const now = new Date().toISOString()
        const save = applyPatch(findTask(tasks, id), patch, now, selfLink(sourceId, id))
        return { save, result: save }
      })
      return fullTask(sourceId, saved)
    },
    create: async (input) =>
      (await storeFor(input.sourceId))
        .write((tasks) => {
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
            comments: [],
            goal: null,
            blocked: null,
            waitsOn: []
          }
          const save = applyPatch(blank, input, now, selfLink(input.sourceId, id))
          return { save, result: save }
        })
        .then((saved) => fullTask(input.sourceId, saved)),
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
