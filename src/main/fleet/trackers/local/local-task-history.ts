// Forca fork: the events a change on a Local task writes, and the story an old task without
// recorded events still tells (fleet/plans/tasks-redesign.md, Data changes 1).
import { getStructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { TaskPatch } from '../../../../shared/fleet/trackers/tracker-types'
import {
  appendTaskEvents,
  CHECK_FAILED_PREFIX,
  CHECK_PASSED_PREFIX,
  PERSON,
  type TaskActor,
  type TaskEvent
} from '../../../../shared/fleet/trackers/task-history'
import {
  answerOption,
  answerText,
  decisionOf
} from '../../../../shared/fleet/trackers/task-structured'
import { localStatusOf } from './local-task-patch'
import { botOfSession } from '../bots/session-bot'
import type { LocalComment, LocalTask } from './local-task-model'

/** The chat's agent as this host's session store names it (claude, codex, …). */
function sessionAgent(sessionId: string): string | undefined {
  try {
    return getStructuredAgentSessionHost()?.deps.store.getRecord(sessionId)?.provider
  } catch {
    return undefined
  }
}

/**
 * Who makes a change. Calls without an actor (the app's own screens) are the person. An agent's
 * name comes from this host's record of its chat when there is one; the CLI's guess otherwise. A
 * chat in a bot's home also names the bot.
 */
export function resolveActor(actor: TaskActor | undefined): TaskActor {
  if (actor?.type !== 'agent') {
    return actor ?? PERSON
  }
  const known = actor.sessionId ? sessionAgent(actor.sessionId) : undefined
  const botName = actor.sessionId ? botOfSession(actor.sessionId)?.name : undefined
  return {
    ...actor,
    ...(known ? { agent: known } : {}),
    ...(botName ? { botName } : {})
  }
}

const HANDOFF = /^\s*handoff:\s*/i

const handoffText = (body: string) =>
  HANDOFF.test(body) ? body.replace(HANDOFF, '').trim() || null : null

const checkOutcome = (body: string) =>
  body.startsWith(CHECK_PASSED_PREFIX)
    ? ('passed' as const)
    : body.startsWith(CHECK_FAILED_PREFIX)
      ? ('failed' as const)
      : null

/** The event a comment makes: an answer, a handoff, a check result, or a plain comment. */
function commentEvent(task: LocalTask, comment: LocalComment, actor: TaskActor): TaskEvent | null {
  const base = { at: comment.createdAt, actor }
  const answer = answerText(comment.body)
  const decision = answer !== null ? decisionOf(task) : undefined
  if (answer !== null && decision) {
    const option = answerOption(answer, decision.options.length)
    return { ...base, kind: 'answered', text: answer, ...(option !== undefined ? { option } : {}) }
  }
  const handoff = handoffText(comment.body)
  if (handoff) {
    return { ...base, kind: 'finished', handoff }
  }
  // A check result writes its own event; its comment only mirrors it.
  return checkOutcome(comment.body) && task.check?.result
    ? null
    : { ...base, kind: 'comment', commentId: comment.id }
}

/** An old task's story from its dates and comments, marked as rebuilt. */
function rebuiltHistory(task: LocalTask): TaskEvent[] {
  const events: TaskEvent[] = [{ at: task.createdAt, actor: PERSON, kind: 'created' }]
  for (const comment of task.comments) {
    const outcome = checkOutcome(comment.body)
    const note = comment.body.replace(/^Check (?:passed|failed)[:.]?\s*/, '')
    const event: TaskEvent | null = outcome
      ? {
          at: comment.createdAt,
          actor: comment.actor ?? PERSON,
          kind: 'check-result',
          outcome,
          ...(note ? { note } : {})
        }
      : commentEvent(task, comment, comment.actor ?? PERSON)
    if (event) {
      events.push(event)
    }
  }
  if (task.doneAt) {
    events.push({ at: task.doneAt, actor: PERSON, kind: 'status', from: null, to: task.status })
  }
  return events
    .map((event): TaskEvent => ({ ...event, derived: true }))
    .sort((a, b) => a.at.localeCompare(b.at))
}

/** The recorded events, or for a task from before they were recorded, its rebuilt story. */
export function historyOf(task: LocalTask): TaskEvent[] {
  return task.history.length ? task.history : rebuiltHistory(task)
}

/**
 * Adds events to a changed task. The story so far comes from the task before the change, so an
 * old task keeps its rebuilt story in front of them, without the change in it twice.
 */
export function withEvents(task: LocalTask, events: TaskEvent[], before = task): LocalTask {
  return events.length ? { ...task, history: appendTaskEvents(historyOf(before), events) } : task
}

/** The parent's note that a task was made from it. */
export function followUpEvent(
  child: { key: string; title: string; createdAt: string | null },
  actor: TaskActor
): TaskEvent {
  const at = child.createdAt ?? new Date().toISOString()
  return { at, actor, kind: 'follow-up', child: child.key, title: child.title }
}

/** What a patch changed that the story shows: a linked chat, a status move, a goal move. */
export function patchEvents(
  before: LocalTask,
  after: LocalTask,
  patch: TaskPatch,
  actor: TaskActor,
  at: string
): TaskEvent[] {
  const events: TaskEvent[] = []
  if (patch.chatId && !before.chats.includes(patch.chatId)) {
    events.push({ at, actor, kind: 'chat-linked', sessionId: patch.chatId })
  }
  if (patch.unlinkChatId && before.chats.includes(patch.unlinkChatId)) {
    events.push({ at, actor, kind: 'chat-unlinked', sessionId: patch.unlinkChatId })
  }
  if (before.status !== after.status) {
    const from = localStatusOf(before.status).category
    const to = localStatusOf(after.status).category
    const kind =
      actor.type === 'system' ? 'tidy' : from === 'todo' && to === 'doing' ? 'started' : 'status'
    events.push({ at, actor, kind, from: before.status, to: after.status })
  }
  if (patch.goalId !== undefined && before.goal !== after.goal) {
    events.push({ at, actor, kind: 'goal-changed', from: before.goal, to: after.goal })
  }
  return events
}

/**
 * `after` with `comment` added to `before`, plus its event. An answer on a Decide task also fills
 * its stored answer, so the answer reads the same whether it came from the app or the CLI.
 */
export function withCommentEvent(
  before: LocalTask,
  after: LocalTask,
  comment: LocalComment,
  actor: TaskActor
): LocalTask {
  const event = commentEvent(before, comment, actor)
  if (!event) {
    return after
  }
  const decision = event.kind === 'answered' ? decisionOf(before) : undefined
  const answered = decision
    ? {
        ...after,
        decision: {
          ...decision,
          answer: {
            text: event.kind === 'answered' ? event.text : '',
            at: event.at,
            actor,
            ...(event.kind === 'answered' && event.option !== undefined
              ? { option: event.option }
              : {})
          }
        }
      }
    : after
  return withEvents(answered, [event], before)
}
