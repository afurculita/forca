// Forca fork: how a Local task shows to the rest of Forca: summary, full task and comments.
import { userInfo } from 'node:os'
import type {
  FleetTask,
  FleetTaskSummary,
  LocalKeys,
  TaskComment
} from '../../../../shared/fleet/trackers/tracker-types'
import { taskKey } from '../../../../shared/fleet/trackers/task-keys'
import { localStatusOf as statusOf } from './local-task-patch'
import type { LocalTask } from './local-task-model'
import { linkedTask, type WaitsLookup } from './local-task-links'
import { historyOf } from './local-task-history'
import { checkOf, decisionOf } from '../../../../shared/fleet/trackers/task-structured'

export function author(): string {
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

export type Keyed = { repoId: string; keys: LocalKeys }

export function toSummary(
  { repoId, keys }: Keyed,
  task: LocalTask,
  waits: WaitsLookup
): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: repoId, id: String(task.id) },
    key: taskKey(keys, task.id),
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
    planning: planningOf(task, waits),
    history: historyOf(task),
    ...structuredOf(task)
  }
}

/** The decision and check, stored or read from an old task's body and comments. */
function structuredOf(task: LocalTask): Pick<FleetTaskSummary, 'decision' | 'check'> {
  const decision = decisionOf(task)
  const check = checkOf(task)
  return { ...(decision ? { decision } : {}), ...(check ? { check } : {}) }
}

export function toTask(source: Keyed, task: LocalTask, waits: WaitsLookup): FleetTask {
  return { ...toSummary(source, task, waits), descriptionMarkdown: task.description }
}

export function toComment(comment: LocalTask['comments'][number]): TaskComment {
  return {
    id: comment.id,
    author: comment.author,
    bodyMarkdown: comment.body,
    createdAt: comment.createdAt,
    ...(comment.actor ? { actor: comment.actor } : {})
  }
}
