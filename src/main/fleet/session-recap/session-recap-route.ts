// Forca fork: who writes a chat's recap. A Claude chat asks its own running agent, like Claude
// Code's own recap: the chat's model reads the whole conversation from its warm prompt cache.
// When the cache has gone cold or the agent has stopped, the recap is skipped (facts only), as
// Claude Code skips its recap then. Other agents get the Haiku recap from the chat's events.
import type { AgentSessionPromptCacheClock } from '../../native-chat/agent-session-wire/recovery/structured-agent-session-idle-compaction'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { SessionRecapSkip } from '../../../shared/fleet/session-recap/session-recap-types'

export type SessionRecapRoute =
  | { kind: 'chat'; ask: (question: string, signal?: AbortSignal) => Promise<string> }
  | { kind: 'skip'; reason: SessionRecapSkip }
  | { kind: 'events' }

/** Leaves room for the question itself to reach the API before the cache expires. */
const CACHE_MARGIN_MS = 15_000

/** Why the cache cannot be counted on, or null when it is warm. */
export function promptCacheState(
  clock: AgentSessionPromptCacheClock | null,
  now: number
): Exclude<SessionRecapSkip, 'not-running'> | null {
  if (!clock) {
    return 'cache-unknown'
  }
  return now < clock.requestedAt + clock.ttlMs - CACHE_MARGIN_MS ? null : 'cache-cold'
}

export type SessionRecapRouteHost = {
  provider: (sessionId: string) => string | undefined
  cacheClock: (sessionId: string) => AgentSessionPromptCacheClock | null
  askSideQuestion: (
    sessionId: string,
    question: string,
    signal?: AbortSignal
  ) => Promise<string> | null
}

function liveHost(): SessionRecapRouteHost | null {
  const host = getStructuredAgentSessionHost()
  if (!host) {
    return null
  }
  const { adapter, agents, store } = host.deps
  const provider = (sessionId: string): string | undefined => store.getRecord(sessionId)?.provider
  return {
    provider,
    cacheClock: (sessionId) => adapter.promptCacheClock?.(sessionId) ?? null,
    // Asks the chat's own agent adapter; it answers null when that chat's agent is not running.
    askSideQuestion: (sessionId, question, signal) => {
      const agent = provider(sessionId)
      const owner = agent ? agents.registration(agent)?.adapter : undefined
      return owner?.askSideQuestion?.(sessionId, question, signal) ?? null
    }
  }
}

/** Tests only: a fixed answer stands in for the chat's agent, since the e2e agent is a stub. */
const E2E_ANSWER = 'FORCA_E2E_RECAP_ANSWER'

export function sessionRecapRoute(
  sessionId: string,
  host: SessionRecapRouteHost | null = liveHost(),
  now = Date.now()
): SessionRecapRoute {
  const e2e = process.env[E2E_ANSWER]
  if (e2e) {
    return { kind: 'chat', ask: () => Promise.resolve(e2e) }
  }
  if (!host || host.provider(sessionId) !== 'claude') {
    return { kind: 'events' }
  }
  const cache = promptCacheState(host.cacheClock(sessionId), now)
  if (cache) {
    return { kind: 'skip', reason: cache }
  }
  return {
    kind: 'chat',
    ask: (question, signal) => {
      const answer = host.askSideQuestion(sessionId, question, signal)
      return answer ?? Promise.reject(new SessionRecapNotRunningError())
    }
  }
}

/** The chat's agent stopped between the route check and the question. */
export class SessionRecapNotRunningError extends Error {
  constructor() {
    super('Claude is not running in this chat.')
  }
}
