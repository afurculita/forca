// Forca fork: writes a chat's recap summary, or a "while you were away" catch-up, with Claude and
// the model the user picked (Haiku by default). Summaries are saved next to their facts.
import os from 'node:os'
import {
  buildSessionRecapCatchUpPrompt,
  buildSessionRecapPrompt,
  parseSessionRecapAnswer
} from '../../../shared/fleet/session-recap/session-recap-prompt'
import type {
  SessionRecapCatchUp,
  SessionRecapCatchUpInput,
  SessionRecapModel,
  SessionRecapRecord,
  SessionRecapSummarizeInput
} from '../../../shared/fleet/session-recap/session-recap-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'
import { readSessionRecapConfig, saveSessionRecapSummary } from './session-recap-store'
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

export async function summarizeSession(
  host: SessionRecapHost,
  input: SessionRecapSummarizeInput,
  signal?: AbortSignal
): Promise<SessionRecapRecord> {
  const lane = `fleet-session-recap:${input.sessionId}`
  // The same answer suggests a new chat title, when the chat may be renamed.
  const retitle = prepareRecapRetitle(input.sessionId)
  const prompt = buildSessionRecapPrompt({
    ...input,
    ...(retitle ? { title: { current: retitle.current, style: retitle.style } } : {})
  })
  const answer = await askRecapModel(host, lane, prompt, signal)
  const parsed = parseSessionRecapAnswer(answer.raw)
  if (!parsed) {
    throw new SessionRecapUserError(`${answer.agent} gave no usable recap.`)
  }
  const { title, ...fields } = parsed
  if (retitle && title) {
    void retitle.apply(title)
  }
  return saveSessionRecapSummary(input.sessionId, input.facts, {
    ...fields,
    model: answer.model,
    at: Date.now(),
    cursor: input.cursor
  })
}

/** Not saved: it describes one absence, and the next return asks again. */
export async function catchUpSession(
  host: SessionRecapHost,
  input: SessionRecapCatchUpInput,
  signal?: AbortSignal
): Promise<SessionRecapCatchUp> {
  const lane = `fleet-session-recap-away:${input.sessionId}`
  const background = await readSessionRecapBackground(input.sessionId)
  const prompt = buildSessionRecapCatchUpPrompt({ ...input, background })
  const answer = await askRecapModel(host, lane, prompt, signal)
  const parsed = parseSessionRecapAnswer(answer.raw)
  if (!parsed) {
    throw new SessionRecapUserError(`${answer.agent} gave no usable catch-up.`)
  }
  const { headline, goal, done, problems } = parsed
  return { headline, goal, done, problems }
}
