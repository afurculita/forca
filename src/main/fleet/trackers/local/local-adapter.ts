import { userInfo } from 'node:os'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskSummary,
  type TaskComment,
  type TaskQuery,
  type TrackerCapability
} from '../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../shared/fleet/trackers/fleet-task-status-match'
import { TrackerUserError, type TrackerAdapter } from '../tracker-adapter'
import { readTrackersConfig } from '../tracker-config-store'
import {
  DEFAULT_LOCAL_PRIORITIES,
  DEFAULT_LOCAL_STATUSES,
  type LocalTask
} from './local-task-model'
import type { LocalTaskStore } from './local-task-stores'
import { placeFor, placeLabel, storeAt } from './local-task-place'
import { linkedTask, linksOf, type WaitsLookup } from './local-task-links'
import { pageOf, matchesQuery } from '../tracker-query'
import {
  addLocalComment,
  applyLocalPatch,
  localStatusOf as statusOf,
  newLocalTask,
  nextLocalId
} from './local-task-patch'
import { planLocalImport } from './local-task-import'
import { listGoals } from '../goals/goal-store'
import { laterTime } from '../../../../shared/fleet/trackers/task-time'

const CAPABILITIES: TrackerCapability[] = [
  'search',
  'get',
  'update',
  'create',
  'comments',
  'addComment',
  'fields',
  'planning',
  'delete',
  'import'
]

function author(): string {
  try {
    return userInfo().username || 'me'
  } catch {
    return 'me'
  }
}

function planningOf(task: LocalTask, waits: WaitsLookup): FleetTaskSummary['planning'] {
  const waitsOn = task.waitsOn.map((link) => linkedTask(link, waits))
  return {
    goalId: task.goal,
    blockedReason: task.blocked,
    waitsOn,
    cameFrom: task.from ? linkedTask(task.from, waits) : null,
    chats: task.chats,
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
    doneAt: task.doneAt,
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
    return storeAt(repo, await placeFor(repo, await readTrackersConfig()))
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
    for (const link of new Set(tasks.flatMap(linksOf))) {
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
    const own = linksOf(task).length ? await (await storeFor(sourceId)).list() : []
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
    sources: async () => {
      const config = await readTrackersConfig()
      return Promise.all(
        listRepos().map(async (repo) => ({
          id: repo.id,
          label: repo.displayName,
          group: placeLabel(await placeFor(repo, config))
        }))
      )
    },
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
        const save = applyLocalPatch(findTask(tasks, id), patch, now, selfLink(sourceId, id))
        return { save, result: save }
      })
      return fullTask(sourceId, saved)
    },
    create: async (input) =>
      (await storeFor(input.sourceId))
        .write((tasks) => {
          const now = new Date().toISOString()
          const id = nextLocalId(tasks)
          const blank = newLocalTask(id, input.title, input.createdAt ?? now)
          const save = applyLocalPatch(blank, input, now, selfLink(input.sourceId, id))
          // A task brought over with its own dates keeps them, so lists sort by its history.
          if (input.createdAt) {
            save.updatedAt = laterTime(save.createdAt, save.doneAt ?? save.createdAt)
          }
          return { save, result: save }
        })
        .then((saved) => fullTask(input.sourceId, saved)),
    comments: async (sourceId, id) =>
      findTask(await (await storeFor(sourceId)).list(), id).comments.map(toComment),
    addComment: async (sourceId, id, bodyMarkdown, options) =>
      (await storeFor(sourceId)).write((tasks) => {
        const { task, comment } = addLocalComment(
          findTask(tasks, id),
          { body: bodyMarkdown, author: author(), at: options?.at },
          new Date().toISOString()
        )
        return { save: task, result: toComment(comment) }
      }),
    delete: async (sourceId, ids) =>
      (await storeFor(sourceId)).write((tasks) => {
        // All or nothing: one wrong key deletes none.
        const gone = [...new Set(ids)].map((id) => findTask(tasks, id))
        return {
          remove: gone.map((task) => task.id),
          result: gone.map((task) => ({ key: `LOCAL-${task.id}`, title: task.title }))
        }
      }),
    importTasks: async (sourceId, items, dryRun) => {
      const goals = items.some((item) => item.goal !== undefined) ? await listGoals() : []
      return (await storeFor(sourceId)).write((tasks) => {
        const plan = planLocalImport({
          sourceId,
          existing: tasks,
          items,
          goals,
          now: new Date().toISOString(),
          author: author()
        })
        if (plan.errors.length) {
          throw new TrackerUserError(
            `Nothing was imported. Fix these and run it again:\n${plan.errors.join('\n')}`
          )
        }
        const result = { dryRun, tasks: plan.result }
        return dryRun ? { result } : { save: plan.tasks, result }
      })
    },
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
