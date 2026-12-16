// Forca fork: the session recap's shapes. Facts come from the chat with no model; the summary
// is written by a fast model (Haiku by default). See fleet/plans/session-recap.md.

/** Who changed a file: `main` is the chat's own agent, anything else a subagent id. */
export const SESSION_RECAP_MAIN_AGENT = 'main'

export type SessionRecapFile = {
  path: string
  added: number
  removed: number
  deleted: boolean
  /** Agent ids that edited the file, first editor first. */
  agents: string[]
}

export type SessionRecapAgentState = 'working' | 'idle' | 'done' | 'failed' | 'stopped'

export type SessionRecapAgent = {
  id: string
  /** Its role, such as "Explore"; the label when it has none. */
  name: string
  /** The job it was given (the provider's task name). */
  job: string
  state: SessionRecapAgentState
  /** The newest thing it said; once settled, its result. Cut short. */
  last?: string
  /** The subagent that started it; absent when the chat's own agent did. */
  parent?: string
}

export type SessionRecapFacts = {
  files: SessionRecapFile[]
  added: number
  removed: number
  agents: SessionRecapAgent[]
  /** What the chat is doing right now, in the chat's own words; null when idle. */
  now: string | null
  working: boolean
  /** Only part of the chat's history was loaded when these were counted. */
  partial: boolean
  /** Epoch ms. */
  at: number
}

export type SessionRecapSummary = {
  headline: string
  /** What the user wants done. Absent in recaps saved before it existed. */
  goal?: string | null
  /** Things built, fixed or decided: outcomes, not the agent's steps. */
  done: string[]
  /** Roadblocks and problems met, each saying whether it is solved or still open. */
  problems?: string[]
  now: string | null
  needsYou: string | null
  /** The model alias that wrote it. */
  model: string
  /** Epoch ms. */
  at: number
  /** The id of the newest message it has read; the next update sends only the ones after it. */
  cursor: string | null
}

/** Why no recap was written: a Claude chat's recap needs its agent running with a warm prompt
 *  cache, as Claude Code's own recap does. */
export type SessionRecapSkip = 'not-running' | 'cache-cold' | 'cache-unknown'

/** `SessionRecapSummary.model` when the chat's own agent wrote it. */
export const SESSION_RECAP_CHAT_MODEL = 'chat'

export type SessionRecapRecord = {
  sessionId: string
  facts?: SessionRecapFacts
  summary?: SessionRecapSummary
  /** Set on a summarize answer that wrote nothing new; never saved. */
  skipped?: SessionRecapSkip
}

export const SESSION_RECAP_MODELS = ['haiku', 'sonnet', 'opus', 'off'] as const
export type SessionRecapModel = (typeof SESSION_RECAP_MODELS)[number]

/** Minutes away before the "while you were away" card shows; 0 turns it off. */
export const SESSION_RECAP_AWAY_MINUTES = [0, 5, 15, 30] as const
export type SessionRecapAwayMinutes = (typeof SESSION_RECAP_AWAY_MINUTES)[number]

export type SessionRecapConfig = { model: SessionRecapModel; awayMinutes: SessionRecapAwayMinutes }

export const DEFAULT_SESSION_RECAP_CONFIG: SessionRecapConfig = { model: 'haiku', awayMinutes: 5 }

/** A short "since you left" summary. Never saved: it is about one person's absence. */
export type SessionRecapCatchUp = {
  headline: string
  goal: string | null
  done: string[]
  problems: string[]
}

export type SessionRecapCatchUpInput = {
  sessionId: string
  events: string
  facts: SessionRecapFacts
  /** When you left, and how many prompts came since: shown on the recap row in the chat. */
  since?: number
  prompts?: number
  /** You asked for this recap; absent, you came back to the chat. */
  asked?: boolean
}

/** What the renderer sends to write a summary: the new events and the summary they extend. */
export type SessionRecapSummarizeInput = {
  sessionId: string
  events: string
  cursor: string | null
  facts: SessionRecapFacts
  previous?: SessionRecapSummary
}

export function isSessionRecapAwayMinutes(value: unknown): value is SessionRecapAwayMinutes {
  return SESSION_RECAP_AWAY_MINUTES.some((minutes) => minutes === value)
}

export function isSessionRecapModel(value: unknown): value is SessionRecapModel {
  return SESSION_RECAP_MODELS.some((model) => model === value)
}
