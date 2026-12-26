// Forca fork: what happened on a task and who did it, plus structured decisions and checks
// (fleet/plans/tasks-redesign.md, Data changes 1 and 2).
import { jsonRecord } from './json-record'

/** Who did something: the founder, an agent chat, or Forca itself (the automatic tidy). */
export type TaskActor =
  | { type: 'person' }
  /** `botName`: the bot whose chat it is, when the session belongs to one. */
  | { type: 'agent'; agent: string; sessionId?: string; botName?: string }
  | { type: 'system' }

export const PERSON: TaskActor = { type: 'person' }
export const SYSTEM: TaskActor = { type: 'system' }

export type TaskEventKind =
  | 'created'
  | 'status'
  | 'started'
  | 'chat-linked'
  | 'chat-unlinked'
  | 'asked'
  | 'answered'
  | 'check-result'
  | 'follow-up'
  | 'finished'
  | 'tidy'
  | 'comment'
  | 'goal-changed'

export type CheckOutcome = 'passed' | 'failed'

type EventBase = {
  /** ISO time. */
  at: string
  actor: TaskActor
  /** Rebuilt from an old task's dates and comments, not recorded when it happened. */
  derived?: true
}

export type TaskEvent = EventBase &
  (
    | { kind: 'created' }
    /** Status ids; `from` is null when an old task's earlier status is unknown. */
    | { kind: 'status' | 'started' | 'tidy'; from: string | null; to: string }
    | { kind: 'chat-linked' | 'chat-unlinked'; sessionId: string }
    | { kind: 'asked' }
    /** `option` is the 0-based index into the decision's options, when an option was picked. */
    | { kind: 'answered'; option?: number; text: string }
    | { kind: 'check-result'; outcome: CheckOutcome; note?: string }
    | { kind: 'follow-up'; child: string; title?: string }
    | { kind: 'finished'; handoff: string }
    | { kind: 'comment'; commentId: string }
    | { kind: 'goal-changed'; from: string | null; to: string | null }
  )

/** A task keeps its latest events only. */
export const MAX_TASK_EVENTS = 200

export type DecisionAnswer = {
  /** 0-based index into `options`. */
  option?: number
  text: string
  at: string
  actor: TaskActor
}

export type TaskDecision = {
  options: string[]
  /** 0-based index into `options`. */
  recommended?: number
  answer?: DecisionAnswer
}

export type CheckResult = {
  outcome: CheckOutcome
  note?: string
  at: string
  actor: TaskActor
}

export type TaskCheck = {
  steps: string[]
  result?: CheckResult
}

const str = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null

const index = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined

/** An actor as stored; files are edited by hand, so anything odd reads as the person. */
export function normalizeTaskActor(value: unknown): TaskActor | null {
  const raw = jsonRecord(value)
  if (raw?.type === 'person' || raw?.type === 'system') {
    return { type: raw.type }
  }
  const agent = str(raw?.agent)
  if (raw?.type === 'agent' && agent) {
    const sessionId = str(raw.sessionId)
    const botName = str(raw.botName)
    return {
      type: 'agent',
      agent,
      ...(sessionId ? { sessionId } : {}),
      ...(botName ? { botName } : {})
    }
  }
  return null
}

function normalizeEvent(value: unknown): TaskEvent | null {
  const raw = jsonRecord(value)
  const at = str(raw?.at)
  if (!raw || !at) {
    return null
  }
  const base = {
    at,
    actor: normalizeTaskActor(raw.actor) ?? PERSON,
    ...(raw.derived === true ? { derived: true as const } : {})
  }
  const nullable = (v: unknown) => str(v) ?? null
  switch (raw.kind) {
    case 'created':
    case 'asked':
      return { ...base, kind: raw.kind }
    case 'status':
    case 'started':
    case 'tidy': {
      const to = str(raw.to)
      return to ? { ...base, kind: raw.kind, from: nullable(raw.from), to } : null
    }
    case 'chat-linked':
    case 'chat-unlinked': {
      const sessionId = str(raw.sessionId)
      return sessionId ? { ...base, kind: raw.kind, sessionId } : null
    }
    case 'answered': {
      const text = str(raw.text)
      const option = index(raw.option)
      return text !== null || option !== undefined
        ? { ...base, kind: raw.kind, text: text ?? '', ...(option !== undefined ? { option } : {}) }
        : null
    }
    case 'check-result': {
      const note = str(raw.note)
      return raw.outcome === 'passed' || raw.outcome === 'failed'
        ? { ...base, kind: raw.kind, outcome: raw.outcome, ...(note ? { note } : {}) }
        : null
    }
    case 'follow-up': {
      const child = str(raw.child)
      const title = str(raw.title)
      return child ? { ...base, kind: raw.kind, child, ...(title ? { title } : {}) } : null
    }
    case 'finished': {
      const handoff = str(raw.handoff)
      return handoff ? { ...base, kind: raw.kind, handoff } : null
    }
    case 'comment': {
      const commentId = str(raw.commentId)
      return commentId ? { ...base, kind: raw.kind, commentId } : null
    }
    case 'goal-changed':
      return { ...base, kind: raw.kind, from: nullable(raw.from), to: nullable(raw.to) }
    default:
      return null
  }
}

/** Events as stored, oldest first, the latest MAX_TASK_EVENTS; unknown kinds are dropped. */
export function normalizeTaskEvents(value: unknown): TaskEvent[] {
  const list = Array.isArray(value) ? value : []
  return list
    .map(normalizeEvent)
    .filter((event): event is TaskEvent => event !== null)
    .slice(-MAX_TASK_EVENTS)
}

/** Adds events at the end and drops the oldest past the cap. */
export function appendTaskEvents(history: readonly TaskEvent[], events: TaskEvent[]): TaskEvent[] {
  return [...history, ...events].slice(-MAX_TASK_EVENTS)
}

function normalizeAnswer(value: unknown): DecisionAnswer | undefined {
  const raw = jsonRecord(value)
  const at = str(raw?.at)
  if (!raw || !at || typeof raw.text !== 'string') {
    return undefined
  }
  const option = index(raw.option)
  return {
    text: raw.text,
    at,
    actor: normalizeTaskActor(raw.actor) ?? PERSON,
    ...(option !== undefined ? { option } : {})
  }
}

export function normalizeTaskDecision(value: unknown): TaskDecision | undefined {
  const raw = jsonRecord(value)
  if (!raw || !Array.isArray(raw.options)) {
    return undefined
  }
  const options = raw.options.filter((o): o is string => typeof o === 'string')
  const recommended = index(raw.recommended)
  const answer = normalizeAnswer(raw.answer)
  return {
    options,
    ...(recommended !== undefined && recommended < options.length ? { recommended } : {}),
    ...(answer ? { answer } : {})
  }
}

export function normalizeTaskCheck(value: unknown): TaskCheck | undefined {
  const raw = jsonRecord(value)
  if (!raw || !Array.isArray(raw.steps)) {
    return undefined
  }
  const result = jsonRecord(raw.result)
  const at = str(result?.at)
  const note = str(result?.note)
  const outcome = result?.outcome
  return {
    steps: raw.steps.filter((s): s is string => typeof s === 'string'),
    ...(result && at && (outcome === 'passed' || outcome === 'failed')
      ? {
          result: {
            outcome,
            at,
            actor: normalizeTaskActor(result.actor) ?? PERSON,
            ...(note ? { note } : {})
          }
        }
      : {})
  }
}

/** "1. Open the app 2. Sign in" or one step per line, as plain steps. */
export function checkSteps(text: string): string[] {
  return text
    .split('\n')
    .flatMap((line) => line.split(/\s+(?=\d+[.)]\s)/))
    .map((step) => step.replace(/^\s*(?:[-*]\s+|\d+[.)]\s+|\[[ x]\]\s+)/i, '').trim())
    .filter(Boolean)
}

export const CHECK_PASSED_PREFIX = 'Check passed'
export const CHECK_FAILED_PREFIX = 'Check failed'

/** The comment a check result leaves, so views that read comments show it too. */
export function checkResultComment(outcome: CheckOutcome, note?: string): string {
  const head = outcome === 'passed' ? CHECK_PASSED_PREFIX : CHECK_FAILED_PREFIX
  return note?.trim() ? `${head}: ${note.trim()}` : `${head}.`
}
