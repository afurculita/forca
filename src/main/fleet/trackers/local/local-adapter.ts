import type { Repo } from '../../../../shared/repository/repo-types'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef,
  type LocalKeys,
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
import { linksOf, type WaitsLookup } from './local-task-links'
import { pageOf, matchesQuery } from '../tracker-query'
import {
  addLocalComment,
  applyLocalPatch,
  localStatusOf as statusOf,
  newLocalTask,
  nextLocalId
} from './local-task-patch'
import { runLocalImport } from './local-import-run'
import { laterTime } from '../../../../shared/fleet/trackers/task-time'
import {
  OLD_LOCAL_PREFIX,
  keyNames,
  prefixesOf,
  taskKey
} from '../../../../shared/fleet/trackers/task-keys'
import { localKeysFor, localKeysOf } from './local-task-keys'
import { author, toComment, toSummary, toTask, type Keyed } from './local-task-view'
import {
  followUpEvent,
  patchEvents,
  resolveActor,
  withCommentEvent,
  withEvents
} from './local-task-history'
import type { TaskActor, TaskEvent } from '../../../../shared/fleet/trackers/task-history'
import { checkedTask } from './local-task-check'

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
  const keyed = async (repoId: string): Promise<Keyed> => ({
    repoId,
    keys: await localKeysFor(repoFor(repoId), listRepos())
  })
  const findTask = (tasks: LocalTask[], id: string, keys: LocalKeys): LocalTask => {
    const task = tasks.find((candidate) => String(candidate.id) === id)
    if (!task) {
      throw new TrackerUserError(`Task ${taskKey(keys, id)} was not found.`)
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
    let keys: Map<string, LocalKeys> | null = null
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
      keys ??= found ? await localKeysOf(listRepos()) : null
      const theirs = keys?.get(ref.sourceId)
      lookup.set(link, {
        ref,
        key: found && theirs ? taskKey(theirs, found.id) : null,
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
    return toTask(await keyed(sourceId), task, await resolveWaits(sourceId, own, [task]))
  }

  /** The task a new one came from records it as a follow-up; it may be in another project. */
  const noteFollowUp = async (
    parent: FleetTaskRef | null | undefined,
    child: FleetTask,
    actor: TaskActor
  ): Promise<void> => {
    if (parent?.adapter !== 'local') {
      return
    }
    const { keys } = await keyed(parent.sourceId)
    await (
      await storeFor(parent.sourceId)
    ).write((tasks) => {
      // Recording a follow-up is not a change to the task itself, so its last change stays.
      const task = findTask(tasks, parent.id, keys)
      return { save: withEvents(task, [followUpEvent(child, actor)]), result: null }
    })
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
      const source = await keyed(query.sourceId)
      // Old keys (LOCAL-12, an older prefix) find the task too.
      const alsoNamed = (task: LocalTask) => keyNames(source.keys, task.id).slice(1).join(' ')
      const summaries = tasks
        .map((task) => ({ task, summary: toSummary(source, task, waits) }))
        .filter(({ task, summary }) =>
          matchesQuery(summary, query, `${alsoNamed(task)} ${task.description}`)
        )
        .map(({ summary }) => summary)
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
      return pageOf(summaries, query)
    },
    get: async (sourceId, id) => {
      const tasks = await (await storeFor(sourceId)).list()
      const source = await keyed(sourceId)
      const task = findTask(tasks, id, source.keys)
      return toTask(source, task, await resolveWaits(sourceId, tasks, [task]))
    },
    update: async (sourceId, id, patch) => {
      const { keys } = await keyed(sourceId)
      const saved = await (
        await storeFor(sourceId)
      ).write((tasks) => {
        const now = new Date().toISOString()
        const before = findTask(tasks, id, keys)
        const after = applyLocalPatch(before, patch, now, selfLink(sourceId, id))
        const events = patchEvents(before, after, patch, resolveActor(patch.actor), now)
        const save = withEvents(after, events, before)
        return { save, result: save }
      })
      return fullTask(sourceId, saved)
    },
    create: async (input) => {
      const actor = resolveActor(input.actor)
      const saved = await (
        await storeFor(input.sourceId)
      ).write((tasks) => {
        const now = new Date().toISOString()
        const id = nextLocalId(tasks)
        const blank = newLocalTask(id, input.title, input.createdAt ?? now)
        const made = applyLocalPatch(blank, input, now, selfLink(input.sourceId, id))
        const at = made.createdAt
        const events: TaskEvent[] = [
          { at, actor, kind: 'created' },
          ...(input.decision ? [{ at, actor, kind: 'asked' as const }] : [])
        ]
        const save = { ...made, history: events }
        // A task brought over with its own dates keeps them, so lists sort by its history.
        if (input.createdAt) {
          save.updatedAt = laterTime(save.createdAt, save.doneAt ?? save.createdAt)
        }
        return { save, result: save }
      })
      const task = await fullTask(input.sourceId, saved)
      await noteFollowUp(input.cameFrom, task, actor).catch(() => undefined)
      return task
    },
    comments: async (sourceId, id) => {
      const { keys } = await keyed(sourceId)
      return findTask(await (await storeFor(sourceId)).list(), id, keys).comments.map(toComment)
    },
    addComment: async (sourceId, id, bodyMarkdown, options) => {
      const { keys } = await keyed(sourceId)
      const actor = resolveActor(options?.actor)
      return (await storeFor(sourceId)).write((tasks) => {
        const before = findTask(tasks, id, keys)
        const { task, comment } = addLocalComment(
          before,
          { body: bodyMarkdown, author: author(), at: options?.at, actor },
          new Date().toISOString()
        )
        return { save: withCommentEvent(before, task, comment, actor), result: toComment(comment) }
      })
    },
    recordCheck: async (sourceId, id, result, given) => {
      const { keys } = await keyed(sourceId)
      const actor = resolveActor(given)
      const saved = await (
        await storeFor(sourceId)
      ).write((tasks) => {
        const now = new Date().toISOString()
        const save = checkedTask(findTask(tasks, id, keys), result, actor, now, {
          self: selfLink(sourceId, id),
          key: taskKey(keys, id),
          author: author()
        })
        return { save, result: save }
      })
      return fullTask(sourceId, saved)
    },
    delete: async (sourceId, ids) => {
      const { keys } = await keyed(sourceId)
      return (await storeFor(sourceId)).write((tasks) => {
        // All or nothing: one wrong key deletes none.
        const gone = [...new Set(ids)].map((id) => findTask(tasks, id, keys))
        return {
          remove: gone.map((task) => task.id),
          result: gone.map((task) => ({ key: taskKey(keys, task.id), title: task.title }))
        }
      })
    },
    importTasks: async (sourceId, items, dryRun, features = []) => {
      const all = await localKeysOf(listRepos())
      const keys = all.get(sourceId) ?? (await keyed(sourceId)).keys
      // Another project's key (AVO-3) links to that project's task.
      const ownerOf = (prefix: string): string | null =>
        prefix === OLD_LOCAL_PREFIX
          ? null
          : ([...all].find(
              ([id, theirs]) => id !== sourceId && prefixesOf(theirs).includes(prefix)
            )?.[0] ?? null)
      return runLocalImport({
        sourceId,
        items,
        features,
        dryRun,
        store: await storeFor(sourceId),
        keys,
        ownerOf,
        author: author(),
        listRepos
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
