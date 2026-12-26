// Forca fork (FOR-545): what the task page reads off a task, its project and its chats: the plan
// and phase it is in, the handoff, the live chat, totals and the one main action.
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import { orderedPhases } from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import { PERSON, type TaskActor } from '../../../../../../../shared/fleet/trackers/task-history'
import { checkOf, decisionOf } from '../../../../../../../shared/fleet/trackers/task-structured'
import type {
  FleetTask,
  FleetTaskSummary,
  TaskComment,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'

export type TaskPageScope = { tasks: FleetTaskSummary[]; goals: FleetGoal[] }

export const agentActor = (agent: string | null): TaskActor =>
  agent ? { type: 'agent', agent } : PERSON

/** Working, waiting, or up between turns in a chat nobody closed. */
export function isLiveChat(chat: ChatFacts): boolean {
  if (!chat.found) {
    return false
  }
  return (
    chat.state === 'working' ||
    chat.state === 'waiting' ||
    (chat.state === 'idle' && chat.open !== false)
  )
}

/** How long the chat ran: its working time when known, else first to last activity. */
export function chatLengthMs(chat: ChatFacts): number | null {
  if (chat.activeMs !== null) {
    return chat.activeMs
  }
  if (!chat.startedAt || !chat.lastActiveAt) {
    return null
  }
  const ms = Date.parse(chat.lastActiveAt) - Date.parse(chat.startedAt)
  return Number.isFinite(ms) && ms >= 0 ? ms : null
}

/** The task's chat ids: those it lists, then any its history linked, without repeats. */
export function taskChatIds(task: FleetTask): string[] {
  const linked = (task.history ?? []).flatMap((event) =>
    event.kind === 'chat-linked' ? [event.sessionId] : []
  )
  return [...new Set([...(task.planning?.chats ?? []), ...linked])]
}

export type HandoffPart = { label: 'shipped' | 'left' | 'watch'; text: string }

const PART = /\b(shipped|left|watch)\s*:\s*/gi

/** "Shipped: … Left: … Watch: …" as parts, in their order; null when the text has none. */
export function handoffParts(text: string): HandoffPart[] | null {
  const marks = [...text.matchAll(PART)]
  if (marks.length === 0) {
    return null
  }
  const parts = marks.map((mark, index): HandoffPart => {
    const start = (mark.index ?? 0) + mark[0].length
    const end = marks[index + 1]?.index ?? text.length
    const label = mark[1].toLowerCase()
    return {
      label: label === 'shipped' || label === 'left' ? label : 'watch',
      text: text
        .slice(start, end)
        .replace(/^[\s\-*]+|[\s\-*]+$/g, '')
        .trim()
    }
  })
  return parts.filter((part) => part.text)
}

const HANDOFF = /^\s*handoff:\s*/i

export type Handoff = { text: string; actor: TaskActor; at: string }

/** The latest handoff: from the finish event, else a "Handoff:" comment. */
export function handoffOf(task: FleetTask, comments: readonly TaskComment[]): Handoff | null {
  const finished = (task.history ?? []).findLast((event) => event.kind === 'finished')
  if (finished?.kind === 'finished') {
    return { text: finished.handoff, actor: finished.actor, at: finished.at }
  }
  const comment = comments.findLast((note) => HANDOFF.test(note.bodyMarkdown))
  if (!comment) {
    return null
  }
  const text = comment.bodyMarkdown.replace(HANDOFF, '').trim()
  return text ? { text, actor: comment.actor ?? PERSON, at: comment.createdAt } : null
}

export type PlanFacts = {
  goal: FleetGoal
  feature: FleetGoal | null
  /** 1-based; null when the task is not one of the plan's phases. */
  phase: number | null
  phases: number
  next: FleetTaskSummary | null
}

export function planFacts(task: FleetTask, scope: TaskPageScope | null): PlanFacts | null {
  const goalId = task.planning?.goalId
  const goal = goalId ? scope?.goals.find((candidate) => candidate.id === goalId) : undefined
  if (!goal || !scope) {
    return null
  }
  const phases = orderedPhases(scope.tasks.filter((t) => t.planning?.goalId === goal.id))
  const index = phases.findIndex((phase) => phase.ref.id === task.ref.id)
  return {
    goal,
    feature: goal.featureId
      ? (scope.goals.find((candidate) => candidate.id === goal.featureId) ?? null)
      : null,
    phase: index === -1 ? null : index + 1,
    phases: phases.length,
    next: index === -1 ? null : (phases[index + 1] ?? null)
  }
}

/** Tasks whose "came from" is this one: its decisions, checks and follow-ups. */
export function madeFrom(task: FleetTask, scope: TaskPageScope | null): FleetTaskSummary[] {
  return (scope?.tasks ?? [])
    .filter(
      (candidate) =>
        candidate.planning?.cameFrom?.ref.id === task.ref.id &&
        candidate.planning.cameFrom.ref.sourceId === task.ref.sourceId
    )
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
}

export type ChildState = { text: string; open: boolean }

/** "answered", "passed", "to do": a made-from task's state in a word or two. */
export function childState(child: FleetTaskSummary): ChildState {
  const done = child.status?.category === 'done'
  const kind = workKind(child)
  if (kind === 'decision') {
    const answered = decisionOf({ ...child, description: '', comments: [] })?.answer
    return answered || done ? { text: 'answered', open: false } : { text: 'open', open: true }
  }
  if (kind === 'verify') {
    const result = checkOf({ ...child, description: '' })?.result
    if (result) {
      return { text: result.outcome, open: false }
    }
  }
  return { text: (child.status?.label ?? 'to do').toLowerCase(), open: !done }
}

/** When work started: the first start, else when the task was made. */
export function startedAt(task: FleetTask): string | null {
  const started = (task.history ?? []).find((event) => event.kind === 'started')
  return started?.at ?? task.createdAt
}

export type TaskTotals = {
  chats: number
  chatMs: number
  commits: number
  added: number
  removed: number
}

export function taskTotals(chats: readonly ChatFacts[], commits: TaskCommits | null): TaskTotals {
  return {
    chats: chats.length,
    chatMs: chats.reduce((sum, chat) => sum + (chatLengthMs(chat) ?? 0), 0),
    commits: commits?.commits.length ?? 0,
    added: commits?.added ?? 0,
    removed: commits?.removed ?? 0
  }
}

export type MainAction =
  | { kind: 'answer' }
  | { kind: 'open-chat'; sessionId: string; last: boolean }
  | { kind: 'start' }
  | { kind: 'finish' }

/** The page's one main button: answer an open question, open the live chat, start, or finish. */
export function mainAction(task: FleetTask, chats: readonly ChatFacts[]): MainAction | null {
  const done = task.status?.category === 'done'
  const kind = workKind(task)
  if (!done && kind === 'decision') {
    return { kind: 'answer' }
  }
  const live = chats.find(isLiveChat)
  if (live) {
    return { kind: 'open-chat', sessionId: live.sessionId, last: false }
  }
  if (!done && kind === 'verify') {
    return null
  }
  if (task.status?.category === 'todo' || !task.status) {
    return { kind: 'start' }
  }
  if (!done) {
    return { kind: 'finish' }
  }
  const last = lastChat(chats)
  return last ? { kind: 'open-chat', sessionId: last.sessionId, last: true } : null
}

export function lastChat(chats: readonly ChatFacts[]): ChatFacts | null {
  const known = chats.filter((chat) => chat.found)
  return (
    [...known].sort((a, b) =>
      (b.lastActiveAt ?? b.startedAt ?? '').localeCompare(a.lastActiveAt ?? a.startedAt ?? '')
    )[0] ?? null
  )
}

/** A status id's label: the tracker's own, else the id in words. */
export function statusLabel(id: string | null, statuses: readonly TaskStatus[]): string {
  if (!id) {
    return 'unknown'
  }
  const known = statuses.find((status) => status.id === id)?.label
  if (known) {
    return known
  }
  const words = id.replace(/[-_]+/g, ' ')
  return id === 'wontdo' ? "Won't do" : words.charAt(0).toUpperCase() + words.slice(1)
}
