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
  done: string[]
  now: string | null
  needsYou: string | null
  /** The model alias that wrote it. */
  model: string
  /** Epoch ms. */
  at: number
  /** The id of the newest message it has read; the next update sends only the ones after it. */
  cursor: string | null
}

export type SessionRecapRecord = {
  sessionId: string
  facts?: SessionRecapFacts
  summary?: SessionRecapSummary
}

export const SESSION_RECAP_MODELS = ['haiku', 'sonnet', 'opus', 'off'] as const
export type SessionRecapModel = (typeof SESSION_RECAP_MODELS)[number]

export type SessionRecapConfig = { model: SessionRecapModel }

export const DEFAULT_SESSION_RECAP_CONFIG: SessionRecapConfig = { model: 'haiku' }

/** What the renderer sends to write a summary: the new events and the summary they extend. */
export type SessionRecapSummarizeInput = {
  sessionId: string
  events: string
  cursor: string | null
  facts: SessionRecapFacts
  previous?: SessionRecapSummary
}

export function isSessionRecapModel(value: unknown): value is SessionRecapModel {
  return SESSION_RECAP_MODELS.some((model) => model === value)
}
