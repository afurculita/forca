// Forca fork: focus sessions (fleet/plans/focus-tools.md). Pure rules for a session's timer, its
// moods and which agent notices it holds, so the renderer store and the tests share one answer.

export const FOCUS_MOODS = ['deep', 'write', 'review', 'learn'] as const
export type FocusMood = (typeof FOCUS_MOODS)[number]

/** Background sound during the focus time (step 5); off unless picked. */
export const FOCUS_SOUNDS = ['off', 'rain', 'brown', 'white'] as const
export type FocusSound = (typeof FOCUS_SOUNDS)[number]

export function isFocusSound(value: unknown): value is FocusSound {
  return FOCUS_SOUNDS.some((sound) => sound === value)
}

export type FocusMoodPreset = {
  mood: FocusMood
  minutes: number
  /** Agent notices wait for the break, except an agent asking you something. */
  quietAgents: boolean
  /** Sites with a "during focus" rule stay closed. */
  blockSites: boolean
  /** The mood's two colours, start and end of its gradient. */
  colors: readonly [string, string]
  /** Text drawn on the gradient. */
  ink: string
}

export const FOCUS_MOOD_PRESETS: Record<FocusMood, FocusMoodPreset> = {
  deep: {
    mood: 'deep',
    minutes: 50,
    quietAgents: true,
    blockSites: true,
    colors: ['#5b5bff', '#a34bff'],
    ink: '#fff'
  },
  write: {
    mood: 'write',
    minutes: 25,
    quietAgents: true,
    blockSites: true,
    colors: ['#11c5a4', '#5be37d'],
    ink: '#04291f'
  },
  review: {
    mood: 'review',
    minutes: 25,
    quietAgents: false,
    blockSites: false,
    colors: ['#ffb02e', '#ff5f6d'],
    ink: '#fff'
  },
  learn: {
    mood: 'learn',
    minutes: 45,
    quietAgents: true,
    blockSites: true,
    colors: ['#ff5fa2', '#7c5cff'],
    ink: '#fff'
  }
}

export const FOCUS_LENGTHS = [25, 50, 90] as const
export const FOCUS_MIN_MINUTES = 1
export const FOCUS_MAX_MINUTES = 240

export type FocusSession = {
  id: string
  mood: FocusMood
  /** What the session is for; empty when none was given. */
  task: string
  minutes: number
  breakMinutes: number
  quietAgents: boolean
  /** Sites with a "during focus" rule stay closed during the focus time. */
  blockSites: boolean
  /** No "Open for 5 min" and no rule changes until the focus time ends. */
  locked: boolean
  /** Plays during the focus time only. */
  sound: FocusSound
  /** ms since epoch. */
  startedAt: number
}

export type FocusPhase = 'focus' | 'break' | 'over'

/** 5 minutes after a short session, 10 after 50 or more, in between for lengths in between. */
export function breakMinutesFor(minutes: number): number {
  if (minutes <= 30) {
    return 5
  }
  if (minutes >= 50) {
    return 10
  }
  return Math.round(minutes / 5)
}

export function clampFocusMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) {
    return FOCUS_MOOD_PRESETS.deep.minutes
  }
  return Math.min(FOCUS_MAX_MINUTES, Math.max(FOCUS_MIN_MINUTES, Math.round(minutes)))
}

export function newFocusSession(input: {
  id: string
  mood: FocusMood
  task: string
  minutes: number
  quietAgents: boolean
  blockSites?: boolean
  locked?: boolean
  sound?: FocusSound
  now: number
}): FocusSession {
  const minutes = clampFocusMinutes(input.minutes)
  return {
    id: input.id,
    mood: input.mood,
    task: input.task.trim().slice(0, 200),
    minutes,
    breakMinutes: breakMinutesFor(minutes),
    quietAgents: input.quietAgents,
    blockSites: input.blockSites ?? false,
    locked: input.locked ?? false,
    sound: input.sound ?? 'off',
    startedAt: input.now
  }
}

export function focusEndsAt(session: FocusSession): number {
  return session.startedAt + session.minutes * 60_000
}

export function breakEndsAt(session: FocusSession): number {
  return focusEndsAt(session) + session.breakMinutes * 60_000
}

export function focusPhaseAt(session: FocusSession, now: number): FocusPhase {
  if (now < focusEndsAt(session)) {
    return 'focus'
  }
  return now < breakEndsAt(session) ? 'break' : 'over'
}

/** ms left in the phase on now; 0 once the break is over. */
export function focusPhaseLeftMs(session: FocusSession, now: number): number {
  const phase = focusPhaseAt(session, now)
  if (phase === 'focus') {
    return focusEndsAt(session) - now
  }
  return phase === 'break' ? breakEndsAt(session) - now : 0
}

/** How much of the phase on now has passed, 0..1. */
export function focusPhaseProgress(session: FocusSession, now: number): number {
  const phase = focusPhaseAt(session, now)
  const length = (phase === 'focus' ? session.minutes : session.breakMinutes) * 60_000
  if (phase === 'over' || length <= 0) {
    return 1
  }
  return Math.min(1, Math.max(0, 1 - focusPhaseLeftMs(session, now) / length))
}

/** "18:42" under an hour, "1:05:09" from an hour; rounds up so 0:00 shows only at the end. */
export function formatFocusClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}

/** A plain object read from storage, so its fields can be checked one by one. */
export function isStoredRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isFocusMood(value: unknown): value is FocusMood {
  return FOCUS_MOODS.some((mood) => mood === value)
}

/** A stored session, or null when it is not one (an older or broken value). */
export function parseFocusSession(value: unknown): FocusSession | null {
  if (!isStoredRecord(value)) {
    return null
  }
  const { id, mood, task, minutes, breakMinutes, quietAgents, startedAt } = value
  if (
    typeof id !== 'string' ||
    !isFocusMood(mood) ||
    typeof task !== 'string' ||
    typeof minutes !== 'number' ||
    typeof breakMinutes !== 'number' ||
    typeof quietAgents !== 'boolean' ||
    typeof startedAt !== 'number' ||
    !Number.isFinite(startedAt)
  ) {
    return null
  }
  return {
    id,
    mood,
    task,
    minutes: clampFocusMinutes(minutes),
    breakMinutes: Math.max(0, Math.round(breakMinutes)),
    quietAgents,
    // Sessions saved before site rules had neither.
    blockSites: value.blockSites === true,
    locked: value.locked === true,
    sound: isFocusSound(value.sound) ? value.sound : 'off',
    startedAt
  }
}

/** The facts about an agent notice that decide whether a session holds it. */
export type FocusNoticeFacts = {
  source: string
  /** True when the agent waits on the person: a question or an approval. */
  needsInput: boolean
}

/** A notice waits for the break when agents are quiet, the session is in its focus phase, and no agent is waiting on you. */
export function focusHoldsNotice(
  session: FocusSession | null,
  now: number,
  notice: FocusNoticeFacts
): boolean {
  if (!session || !session.quietAgents || focusPhaseAt(session, now) !== 'focus') {
    return false
  }
  if (notice.source === 'test' || notice.needsInput) {
    return false
  }
  return true
}

export type FocusHeldKind = 'done' | 'failed' | 'bell'

/** A notice held for the break card: one line, and where it leads. */
export type FocusHeldNotice = {
  id: string
  at: number
  title: string
  kind: FocusHeldKind
  worktreeId?: string
  paneKey?: string
}

export function parseFocusHeldNotice(value: unknown): FocusHeldNotice | null {
  if (!isStoredRecord(value)) {
    return null
  }
  const { id, at, title, kind, worktreeId, paneKey } = value
  if (
    typeof id !== 'string' ||
    typeof at !== 'number' ||
    typeof title !== 'string' ||
    (kind !== 'done' && kind !== 'failed' && kind !== 'bell')
  ) {
    return null
  }
  return {
    id,
    at,
    title,
    kind,
    ...(typeof worktreeId === 'string' ? { worktreeId } : {}),
    ...(typeof paneKey === 'string' ? { paneKey } : {})
  }
}
