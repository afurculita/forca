// Forca fork: how a change lands on a Local task, shared by single edits and imports
// (fleet/plans/task-trackers.md).
import type { TaskPatch, TaskStatus } from '../../../../shared/fleet/trackers/tracker-types'
import type { TaskActor } from '../../../../shared/fleet/trackers/task-history'
import { TrackerUserError } from '../tracker-adapter'
import {
  chatIds,
  DEFAULT_LOCAL_STATUSES,
  type LocalComment,
  type LocalTask
} from './local-task-model'
import { fromLink, waitsOnLinks } from './local-task-links'

/** A status by id. An unknown id (typed by hand in a task file) counts as open work. */
export function localStatusOf(id: string): TaskStatus {
  return (
    DEFAULT_LOCAL_STATUSES.find((status) => status.id === id) ?? {
      id,
      label: id,
      category: 'todo'
    }
  )
}

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '')

/** A status by id or label, ignoring case and punctuation ("won't do" finds Won't do). */
export function findLocalStatus(nameOrId: string): TaskStatus | null {
  const wanted = squash(nameOrId)
  return (
    DEFAULT_LOCAL_STATUSES.find(
      (status) => squash(status.id) === wanted || squash(status.label) === wanted
    ) ?? null
  )
}

const isClosed = (statusId: string) => localStatusOf(statusId).category === 'done'

export function newLocalTask(id: number, title: string, createdAt: string): LocalTask {
  return {
    id,
    title,
    description: '',
    status: 'todo',
    assignee: null,
    labels: [],
    priority: null,
    due: null,
    createdAt,
    updatedAt: createdAt,
    doneAt: null,
    comments: [],
    goal: null,
    blocked: null,
    waitsOn: [],
    from: null,
    chats: [],
    history: []
  }
}

export function nextLocalId(tasks: readonly LocalTask[]): number {
  return tasks.reduce((max, task) => Math.max(max, task.id), 0) + 1
}

/**
 * The done time after a change: none while open; the given one; the old one when the task was
 * already closed (Done to Won't do keeps it); otherwise now.
 */
function doneAtAfter(task: LocalTask, statusId: string, patch: TaskPatch, now: string) {
  if (!isClosed(statusId)) {
    return null
  }
  if (patch.doneAt !== undefined) {
    return patch.doneAt
  }
  return isClosed(task.status) ? task.doneAt : now
}

export function applyLocalPatch(
  task: LocalTask,
  patch: TaskPatch,
  now: string,
  self: string
): LocalTask {
  // A done time on an open task closes it as Done.
  const statusId = patch.statusId ?? (patch.doneAt && !isClosed(task.status) ? 'done' : task.status)
  if (patch.doneAt && !isClosed(statusId)) {
    throw new TrackerUserError(
      `A done time needs a closed status (Done or Won't do), not "${localStatusOf(statusId).label}".`
    )
  }
  const doneAt = doneAtAfter(task, statusId, patch, now)
  if (doneAt && doneAt < task.createdAt) {
    throw new TrackerUserError(
      `The done time ${doneAt} is before the task was made (${task.createdAt}).`
    )
  }
  return {
    ...task,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.descriptionMarkdown !== undefined ? { description: patch.descriptionMarkdown } : {}),
    status: statusId,
    doneAt,
    ...(patch.assigneeId !== undefined ? { assignee: patch.assigneeId } : {}),
    ...(patch.labels !== undefined ? { labels: patch.labels } : {}),
    ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
    ...(patch.due !== undefined ? { due: patch.due } : {}),
    ...(patch.goalId !== undefined ? { goal: patch.goalId } : {}),
    ...(patch.blockedReason !== undefined ? { blocked: patch.blockedReason?.trim() || null } : {}),
    ...(patch.waitsOn !== undefined ? { waitsOn: waitsOnLinks(self, patch.waitsOn) } : {}),
    ...(patch.cameFrom !== undefined ? { from: fromLink(self, patch.cameFrom) } : {}),
    ...(patch.chatId ? { chats: chatIds([patch.chatId, ...task.chats]) } : {}),
    ...(patch.unlinkChatId
      ? { chats: task.chats.filter((chat) => chat !== patch.unlinkChatId) }
      : {}),
    ...(patch.decision ? { decision: { ...task.decision, ...patch.decision } } : {}),
    ...(patch.check ? { check: { ...task.check, steps: patch.check.steps } } : {}),
    updatedAt: now
  }
}

/**
 * Adds a comment in time order. A comment with its own time (brought over from another tool)
 * moves the task's last change only forward, so history keeps its order.
 */
export function addLocalComment(
  task: LocalTask,
  comment: { body: string; author: string; at?: string; actor?: TaskActor },
  now: string
): { task: LocalTask; comment: LocalComment } {
  const added: LocalComment = {
    id: `c${task.comments.length + 1}-${Date.now().toString(36)}`,
    author: comment.author,
    body: comment.body,
    createdAt: comment.at ?? now,
    ...(comment.actor ? { actor: comment.actor } : {})
  }
  // Stable sort: comments with the same time keep the order they were added in.
  const comments = [...task.comments, added].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const updatedAt = comment.at ? (task.updatedAt >= comment.at ? task.updatedAt : comment.at) : now
  return { task: { ...task, comments, updatedAt }, comment: added }
}
