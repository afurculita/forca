// Forca fork (FOR-545): a task's story: its history, comments, commits, chats and the decisions and
// checks made from it, as one timeline, oldest first (fleet/plans/tasks-redesign.md, Task page).
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommit } from '../../../../../../../shared/fleet/trackers/task-commits'
import {
  CHECK_FAILED_PREFIX,
  CHECK_PASSED_PREFIX,
  PERSON,
  type TaskEvent
} from '../../../../../../../shared/fleet/trackers/task-history'
import {
  answerText,
  checkOf,
  decisionOf
} from '../../../../../../../shared/fleet/trackers/task-structured'
import type {
  FleetTask,
  FleetTaskSummary,
  TaskComment
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { agentActor } from './task-page-model'
import type { StoryBase as Base, StoryChat, StoryEntry } from './task-story-entry'

/** Commits less than this apart read as one batch. */
const COMMIT_GAP_MS = 30 * 60_000
/** A chat linked this soon after a start is the chat the start opened. */
const START_CHAT_MS = 5 * 60_000

const time = (iso: string) => Date.parse(iso) || 0

function commitBatches(commits: readonly TaskCommit[]): TaskCommit[][] {
  const batches: TaskCommit[][] = []
  for (const commit of [...commits].sort((a, b) => time(a.date) - time(b.date))) {
    const last = batches.at(-1)
    const previous = last?.at(-1)
    if (last && previous && time(commit.date) - time(previous.date) < COMMIT_GAP_MS) {
      last.push(commit)
    } else {
      batches.push([commit])
    }
  }
  return batches
}

const isHandoff = (body: string) => /^\s*handoff:/i.test(body)
const isCheckComment = (body: string) =>
  body.startsWith(CHECK_PASSED_PREFIX) || body.startsWith(CHECK_FAILED_PREFIX)

function optionText(options: readonly string[], option: number | undefined): string | null {
  return option === undefined ? null : (options[option] ?? null)
}

/** A task made from this one, told in its parent's story: a question and its answer, a check. */
function childEntry(
  base: Base,
  child: FleetTaskSummary
): Extract<StoryEntry, { kind: 'asked' | 'check' }> | null {
  const kind = workKind(child)
  const named = { key: child.key, title: child.title }
  if (kind === 'decision') {
    const decision = decisionOf({ ...child, description: '', comments: [] })
    const answer = decision?.answer
    return {
      ...base,
      kind: 'asked',
      child: named,
      answer: answer
        ? {
            text: answer.text,
            option: optionText(decision.options, answer.option),
            at: answer.at,
            actor: answer.actor
          }
        : null
    }
  }
  if (kind === 'verify') {
    const result = checkOf({ ...child, description: '' })?.result
    return {
      ...base,
      kind: 'check',
      child: named,
      outcome: result?.outcome ?? null,
      note: result?.note ?? null
    }
  }
  return null
}

function eventEntry(
  event: TaskEvent,
  index: number,
  task: FleetTask,
  children: ReadonlyMap<string, FleetTaskSummary>
): StoryEntry | null {
  const base: Base = {
    id: `e${index}`,
    at: event.at,
    derived: event.derived === true,
    actor: event.actor
  }
  const options = task.decision?.options ?? []
  switch (event.kind) {
    case 'created':
      return { ...base, kind: 'created' }
    case 'status':
    case 'started':
    case 'tidy':
      return {
        ...base,
        kind: 'status',
        move: event.kind,
        from: event.from,
        to: event.to,
        chat: null
      }
    case 'chat-linked':
      return { ...base, kind: 'chat', chat: { sessionId: event.sessionId, facts: null, nth: 0 } }
    case 'asked':
      return { ...base, kind: 'asked', child: null, answer: null }
    case 'answered':
      return {
        ...base,
        kind: 'answered',
        text: event.text,
        option: optionText(options, event.option)
      }
    case 'check-result':
      return {
        ...base,
        kind: 'check',
        outcome: event.outcome,
        note: event.note ?? null,
        child: null
      }
    case 'follow-up': {
      const child = children.get(event.child)
      const told = child ? childEntry(base, child) : null
      return told ?? { ...base, kind: 'follow-up', child: event.child, title: event.title ?? null }
    }
    case 'finished':
      return { ...base, kind: 'finished', handoff: event.handoff, status: null }
    case 'goal-changed':
      return { ...base, kind: 'goal', from: event.from, to: event.to }
    case 'chat-unlinked':
      return { ...base, kind: 'unlinked', sessionId: event.sessionId }
    case 'comment':
      // Comments come from the comment list, which has their text.
      return null
  }
}

export function buildStory(args: {
  task: FleetTask
  comments: readonly TaskComment[]
  commits: readonly TaskCommit[]
  chats: readonly ChatFacts[]
  /** Tasks made from this one. */
  children: readonly FleetTaskSummary[]
}): StoryEntry[] {
  const { task, comments, commits, chats, children } = args
  const byKey = new Map(children.map((child) => [child.key, child]))
  const history = task.history
  const entries: StoryEntry[] = []
  if (history?.length) {
    history.forEach((event, index) => {
      const entry = eventEntry(event, index, task, byKey)
      if (entry) {
        entries.push(entry)
      }
    })
  } else if (task.createdAt) {
    entries.push({
      id: 'created',
      at: task.createdAt,
      derived: true,
      actor: PERSON,
      kind: 'created'
    })
  }
  // Without a recorded history, every comment is shown; with one, answers, handoffs and check
  // results already have their own entries.
  for (const comment of comments) {
    const body = comment.bodyMarkdown
    const told = answerText(body) !== null || isHandoff(body) || isCheckComment(body)
    if (history?.length && told) {
      continue
    }
    entries.push({
      id: `c${comment.id}`,
      at: comment.createdAt,
      derived: false,
      actor: comment.actor ?? PERSON,
      kind: 'comment',
      body,
      handoff: isHandoff(body)
    })
  }
  // Children the history does not mention yet (made before it was recorded).
  const mentioned = new Set(
    (history ?? []).flatMap((event) => (event.kind === 'follow-up' ? [event.child] : []))
  )
  for (const child of children) {
    if (mentioned.has(child.key) || !child.createdAt) {
      continue
    }
    const base: Base = { id: `k${child.key}`, at: child.createdAt, derived: true, actor: PERSON }
    entries.push(
      childEntry(base, child) ?? {
        ...base,
        kind: 'follow-up',
        child: child.key,
        title: child.title
      }
    )
  }
  commitBatches(commits).forEach((batch, index) => {
    entries.push({
      id: `g${index}`,
      at: batch[0].date,
      derived: false,
      actor: PERSON,
      kind: 'commits',
      commits: batch
    })
  })
  // Chats the history never linked (older tasks) still get their card.
  const linked = new Set(entries.flatMap((e) => (e.kind === 'chat' ? [e.chat.sessionId] : [])))
  for (const facts of chats) {
    if (!linked.has(facts.sessionId)) {
      entries.push({
        id: `s${facts.sessionId}`,
        // A chat that made the task started before it; it shows after the task was made.
        at:
          [facts.startedAt, task.createdAt]
            .filter((v) => v !== null)
            .toSorted()
            .at(-1) ?? '',
        derived: true,
        actor: agentActor(facts.agent),
        kind: 'chat',
        chat: { sessionId: facts.sessionId, facts, nth: 0 }
      })
    }
  }
  const facts = new Map(chats.map((chat) => [chat.sessionId, chat]))
  return withChats(
    withFinishStatus(entries.filter((entry) => entry.at).sort((a, b) => time(a.at) - time(b.at))),
    facts
  )
}

/** A finish and its status move a moment later read as one entry: "Finished … · status Done". */
const FINISH_MOVE_MS = 60_000

function withFinishStatus(entries: StoryEntry[]): StoryEntry[] {
  const out: StoryEntry[] = []
  for (const entry of entries) {
    const finished = out.findLast((candidate) => candidate.kind === 'finished')
    if (
      entry.kind === 'status' &&
      entry.move === 'status' &&
      finished?.kind === 'finished' &&
      finished.status === null &&
      Math.abs(time(entry.at) - time(finished.at)) < FINISH_MOVE_MS
    ) {
      out[out.indexOf(finished)] = { ...finished, status: entry.to }
      continue
    }
    out.push(entry)
  }
  return out
}

/** Numbers the chats, fills in their facts, and puts a chat under the start that opened it. */
function withChats(entries: StoryEntry[], facts: ReadonlyMap<string, ChatFacts>): StoryEntry[] {
  let nth = 0
  const out: StoryEntry[] = []
  for (const entry of entries) {
    if (entry.kind !== 'chat') {
      out.push(entry)
      continue
    }
    nth += 1
    const chatFacts = facts.get(entry.chat.sessionId) ?? entry.chat.facts
    const chat: StoryChat = { ...entry.chat, facts: chatFacts, nth }
    const start = out.findLast((candidate) => candidate.kind === 'status')
    if (
      start?.kind === 'status' &&
      start.move === 'started' &&
      !start.chat &&
      out.at(-1) === start &&
      time(entry.at) - time(start.at) < START_CHAT_MS
    ) {
      out[out.length - 1] = { ...start, chat }
      continue
    }
    out.push({
      ...entry,
      actor: chatFacts?.agent ? agentActor(chatFacts.agent) : entry.actor,
      chat
    })
  }
  return out
}
