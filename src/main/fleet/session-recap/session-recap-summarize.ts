// Forca fork: writes a chat's recap summary, or a "while you were away" catch-up. A Claude chat's
// own agent writes it from the whole conversation, the way Claude Code writes its recap
// (session-recap-route.ts); other chats get the model the user picked (Haiku by default).
// Summaries are saved next to their facts.
import os from 'node:os'
import {
  buildSessionRecapCatchUpPrompt,
  buildSessionRecapPrompt,
  buildSessionRecapSideQuestion,
  parseSessionRecapAnswer
} from '../../../shared/fleet/session-recap/session-recap-prompt'
import {
  SESSION_RECAP_CHAT_MODEL,
  type SessionRecapCatchUp,
  type SessionRecapCatchUpInput,
  type SessionRecapModel,
  type SessionRecapRecord,
  type SessionRecapSummarizeInput,
  type SessionRecapSummary
} from '../../../shared/fleet/session-recap/session-recap-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'
import {
  readSessionRecap,
  readSessionRecapConfig,
  saveSessionRecapSummary
} from './session-recap-store'
import {
  SessionRecapNotRunningError,
  sessionRecapRoute,
  type SessionRecapRoute
} from './session-recap-route'
import { prepareRecapRetitle } from '../chat-naming/chat-retitle-from-recap'
import { readSessionRecapBackground } from './session-recap-background'

export type SessionRecapHost = {
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

// Orca's generic one-answer text task, as the task summary uses it; each chat gets its own lane.
const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const TIMEOUT_MS = 75_000
const cwd = os.homedir()

export class SessionRecapUserError extends Error {}

/** One answer from the recap model, or a user-facing error. */
async function askRecapModel(
  host: SessionRecapHost,
  lane: string,
  prompt: string,
  signal?: AbortSignal
): Promise<{ raw: string; agent: string; model: SessionRecapModel }> {
  const { model } = await readSessionRecapConfig()
  if (model === 'off') {
    throw new SessionRecapUserError('Recap summaries are off.')
  }
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new SessionRecapUserError(localEnv.error)
  }
  // A newer request in the same lane replaces one still running.
  cancelLocalGeneration(OPERATION, cwd, lane)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, lane)
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const result = await runGenerationRequest({
      params: { agentId: AGENT, model },
      prompt,
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new SessionRecapUserError(result.error)
    }
    return { raw: result.rawOutput, agent: result.agentLabel ?? 'The agent', model }
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}

type RecapAnswer = { raw: string; agent: string; model: string }

/** The chat's own agent answers; null when it stopped since the route was chosen. */
async function askChat(
  route: Extract<SessionRecapRoute, { kind: 'chat' }>,
  question: string,
  signal?: AbortSignal
): Promise<RecapAnswer | null> {
  try {
    return {
      raw: await route.ask(question, signal),
      agent: 'Claude',
      model: SESSION_RECAP_CHAT_MODEL
    }
  } catch (error) {
    if (error instanceof SessionRecapNotRunningError) {
      return null
    }
    throw new SessionRecapUserError(error instanceof Error ? error.message : String(error))
  }
}

async function summariesOn(): Promise<void> {
  if ((await readSessionRecapConfig()).model === 'off') {
    throw new SessionRecapUserError('Recap summaries are off.')
  }
}

export async function summarizeSession(
  host: SessionRecapHost,
  input: SessionRecapSummarizeInput,
  signal?: AbortSignal
): Promise<SessionRecapRecord> {
  await summariesOn()
  // The same answer suggests a new chat title, when the chat may be renamed.
  const retitle = prepareRecapRetitle(input.sessionId)
  const title = retitle ? { current: retitle.current, style: retitle.style } : undefined
  const route = sessionRecapRoute(input.sessionId)
  const answer =
    route.kind === 'events'
      ? await askRecapModel(
          host,
          `fleet-session-recap:${input.sessionId}`,
          buildSessionRecapPrompt({ ...input, ...(title ? { title } : {}) }),
          signal
        )
      : route.kind === 'chat'
        ? await askChat(
            route,
            buildSessionRecapSideQuestion({ facts: input.facts, ...(title ? { title } : {}) }),
            signal
          )
        : null
  // Skipped, as Claude Code skips its recap on a cold cache: the saved summary stays.
  if (!answer) {
    return {
      ...(await readSessionRecap(input.sessionId)),
      skipped: route.kind === 'skip' ? route.reason : 'not-running'
    }
  }
  const parsed = parseSessionRecapAnswer(answer.raw)
  if (!parsed) {
    throw new SessionRecapUserError(`${answer.agent} gave no usable recap.`)
  }
  const { title: newTitle, ...fields } = parsed
  if (retitle && newTitle) {
    void retitle.apply(newTitle)
  }
  return saveSessionRecapSummary(input.sessionId, input.facts, {
    ...fields,
    model: answer.model,
    at: Date.now(),
    cursor: input.cursor
  })
}

const fromSummary = ({ headline, goal, done, problems }: SessionRecapSummary) => ({
  headline,
  goal: goal ?? null,
  done,
  problems: problems ?? []
})

/** Not saved: it describes one absence, and the next return asks again. Null: skipped, so the
 *  row carries the facts only. */
export async function catchUpSession(
  host: SessionRecapHost,
  input: SessionRecapCatchUpInput,
  signal?: AbortSignal
): Promise<SessionRecapCatchUp | null> {
  const route = sessionRecapRoute(input.sessionId)
  let answer: RecapAnswer | null = null
  if (route.kind === 'events') {
    const background = await readSessionRecapBackground(input.sessionId)
    answer = await askRecapModel(
      host,
      `fleet-session-recap-away:${input.sessionId}`,
      buildSessionRecapCatchUpPrompt({ ...input, background }),
      signal
    )
  } else if (route.kind === 'chat') {
    answer = await askChat(
      route,
      buildSessionRecapSideQuestion({ facts: input.facts, away: { events: input.events } }),
      signal
    )
  }
  if (!answer) {
    // A summary the chat wrote after you left was written while its cache was warm.
    const saved = (await readSessionRecap(input.sessionId)).summary
    return saved && saved.at > (input.since ?? Number.POSITIVE_INFINITY) ? fromSummary(saved) : null
  }
  const parsed = parseSessionRecapAnswer(answer.raw)
  if (!parsed) {
    throw new SessionRecapUserError(`${answer.agent} gave no usable catch-up.`)
  }
  return fromSummary({ ...parsed, model: answer.model, at: Date.now(), cursor: null })
}
