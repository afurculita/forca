// Forca fork: turns an import file into Local tasks, checking every item before anything is saved
// (`orca fleet-tasks import`, fleet/plans/task-trackers.md).
import {
  fleetTaskUri,
  type LocalKeys,
  type TaskImportItem,
  type TaskImportResult,
  type TaskPatch
} from '../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../shared/fleet/trackers/goal-types'
import { refFromFleetTaskUri } from '../../../../shared/fleet/trackers/fleet-task-status-match'
import { laterTime, parseTaskTime } from '../../../../shared/fleet/trackers/task-time'
import { parseTaskKey, prefixesOf, taskKey } from '../../../../shared/fleet/trackers/task-keys'
import { DEFAULT_LOCAL_PRIORITIES, type LocalTask } from './local-task-model'
import {
  addLocalComment,
  applyLocalPatch,
  findLocalStatus,
  localStatusOf,
  newLocalTask,
  nextLocalId
} from './local-task-patch'

const MAX_WAITS_ON = 20
/** Errors shown at most; a file with a wrong column usually fails every row the same way. */
const MAX_ERRORS = 30

export type LocalImportInput = {
  sourceId: string
  /** This project's key prefixes: FOR-12, an older prefix and LOCAL-12 all name its task 12. */
  keys: LocalKeys
  /** The project another prefix names (AVO in AVO-3), or null. */
  ownerOf: (prefix: string) => string | null
  existing: readonly LocalTask[]
  items: readonly TaskImportItem[]
  /** The goals this project sees, features the file makes included. */
  goals: readonly FleetGoal[]
  /** A feature's file key, lower-case name or id → its goal id. */
  features?: ReadonlyMap<string, string>
  now: string
  author: string
}

export type LocalImportPlan = {
  tasks: LocalTask[]
  result: TaskImportResult['tasks']
  errors: string[]
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function planLocalImport(input: LocalImportInput): LocalImportPlan {
  const errors: string[] = []
  const firstId = nextLocalId(input.existing)
  const linkOf = (id: number) =>
    fleetTaskUri({ adapter: 'local', sourceId: input.sourceId, id: String(id) })
  const ownPrefixes = prefixesOf(input.keys)
  const isOwnKey = (text: string) => ownPrefixes.includes(parseTaskKey(text)?.prefix ?? '')

  // Each item's own key points at the id it will get.
  const keyLinks = new Map<string, string>()
  input.items.forEach((item, index) => {
    const key = item.key?.trim()
    if (!key) {
      return
    }
    if (isOwnKey(key)) {
      errors.push(
        `Item ${index + 1}: key "${key}" looks like this project's task key; pick another.`
      )
    } else if (keyLinks.has(key)) {
      errors.push(`Item ${index + 1}: key "${key}" is used by another item too.`)
    } else {
      keyLinks.set(key, linkOf(firstId + index))
    }
  })
  const existingIds = new Set(input.existing.map((task) => task.id))
  const lastId = firstId + input.items.length - 1

  const tasks: LocalTask[] = []
  const result: TaskImportResult['tasks'] = []
  input.items.forEach((item, index) => {
    const id = firstId + index
    const self = linkOf(id)
    const where = `Item ${index + 1} ("${item.title.slice(0, 60)}")`
    const fail = (message: string) => errors.push(`${where}: ${message}`)

    const time = (value: string | undefined, field: string): string | undefined => {
      if (value === undefined) {
        return undefined
      }
      const parsed = parseTaskTime(value)
      if (!parsed) {
        fail(`${field} "${value}" is not a date (use 2025-03-14 or 2025-03-14T09:30:00Z).`)
      }
      return parsed ?? undefined
    }
    const link = (value: string, field: string): string | null => {
      const text = value.trim()
      const own = keyLinks.get(text)
      if (own) {
        return own
      }
      const key = parseTaskKey(text)
      if (key && ownPrefixes.includes(key.prefix)) {
        const target = Number(key.id)
        if (existingIds.has(target) || (target >= firstId && target <= lastId)) {
          return linkOf(target)
        }
        fail(`${field}: ${text.toUpperCase()} is not a task in this project.`)
        return null
      }
      const owner = key ? input.ownerOf(key.prefix) : null
      if (key && owner) {
        return fleetTaskUri({ adapter: 'local', sourceId: owner, id: key.id })
      }
      const ref = refFromFleetTaskUri(text)
      if (ref) {
        return fleetTaskUri(ref)
      }
      fail(
        `${field}: "${value}" is not an item key, a task key like ${taskKey(input.keys, 12)}, or a forca-task link.`
      )
      return null
    }

    const patch: TaskPatch = {}
    if (item.body !== undefined) {
      patch.descriptionMarkdown = item.body
    }
    if (item.status !== undefined) {
      const status = findLocalStatus(item.status)
      if (status) {
        patch.statusId = status.id
      } else {
        fail(`unknown status "${item.status}".`)
      }
    }
    if (item.assignee?.trim()) {
      patch.assigneeId = item.assignee.trim()
    }
    if (item.labels) {
      patch.labels = [...new Set(item.labels.map((label) => label.trim()).filter(Boolean))]
    }
    if (item.priority !== undefined) {
      const priority = DEFAULT_LOCAL_PRIORITIES.find((p) => same(p, item.priority ?? ''))
      if (priority) {
        patch.priority = priority
      } else {
        fail(`unknown priority "${item.priority}". Use: ${DEFAULT_LOCAL_PRIORITIES.join(', ')}.`)
      }
    }
    if (item.due !== undefined) {
      const day = item.due.trim()
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && parseTaskTime(day)) {
        patch.due = day
      } else {
        fail(`due "${item.due}" is not a day like 2025-03-14.`)
      }
    }
    if (item.goal !== undefined) {
      const byId = input.goals.find((goal) => goal.id === item.goal?.trim())
      const byName = input.goals.filter((goal) => same(goal.name, item.goal ?? ''))
      const goal = byId ?? (byName.length === 1 ? byName[0] : null)
      if (goal) {
        patch.goalId = goal.id
      } else {
        fail(
          byName.length > 1
            ? `more than one goal is named "${item.goal}"; use its id.`
            : `no goal named "${item.goal}".`
        )
      }
    }
    if (item.feature !== undefined) {
      const ref = item.feature.trim()
      const featureId = input.features?.get(ref) ?? input.features?.get(ref.toLowerCase())
      const goal = input.goals.find((g) => g.id === patch.goalId)
      if (!featureId) {
        fail(`no feature "${item.feature}" in this project or the file's features.`)
      } else if (!goal) {
        patch.goalId = featureId
      } else if (goal.id !== featureId && goal.featureId !== featureId) {
        // A goal and a feature together: the goal must be a plan in that feature.
        fail(`goal "${item.goal}" is not a plan in feature "${item.feature}".`)
      }
    }
    if (item.blocked?.trim()) {
      patch.blockedReason = item.blocked.trim()
    }
    const createdAt = time(item.createdAt, 'createdAt')
    const doneAt = time(item.doneAt, 'doneAt')
    const updatedAt = time(item.updatedAt, 'updatedAt')
    if (doneAt) {
      patch.doneAt = doneAt
    }
    const from = item.from !== undefined ? link(item.from, 'from') : null
    const waitsOn = [
      ...new Set((item.waitsOn ?? []).flatMap((value) => link(value, 'waitsOn') ?? []))
    ].filter((target) => target !== self)
    if (from === self) {
      fail('a task cannot come from itself.')
    }
    if (waitsOn.length > MAX_WAITS_ON) {
      fail(`a task can wait on at most ${MAX_WAITS_ON} tasks.`)
    }
    const comments = (item.comments ?? []).map((comment, at) => ({
      body: comment.body,
      author: comment.author?.trim() || input.author,
      at: time(comment.at, `comments[${at + 1}].at`)
    }))

    let task: LocalTask
    try {
      task = applyLocalPatch(
        newLocalTask(id, item.title, createdAt ?? input.now),
        patch,
        input.now,
        self
      )
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error))
      return
    }
    task = { ...task, from, waitsOn }
    for (const comment of comments) {
      task = addLocalComment(task, comment, input.now).task
    }
    // A task brought over with its own dates keeps them, so lists sort by its real history.
    const lastSeen = [task.createdAt, task.doneAt, ...task.comments.map((c) => c.createdAt)]
      .filter((value): value is string => !!value)
      .reduce(laterTime)
    task.updatedAt = updatedAt ?? (createdAt ? lastSeen : input.now)
    tasks.push(task)
    result.push({
      key: taskKey(input.keys, id),
      itemKey: item.key?.trim() || null,
      title: task.title,
      status: localStatusOf(task.status).label,
      comments: task.comments.length
    })
  })

  const shown = errors.slice(0, MAX_ERRORS)
  if (errors.length > MAX_ERRORS) {
    shown.push(`...and ${errors.length - MAX_ERRORS} more.`)
  }
  return { tasks, result, errors: shown }
}
