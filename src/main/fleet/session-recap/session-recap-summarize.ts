// Forca fork: writes a chat's recap summary with Claude and the model the user picked (Haiku by
// default), then saves it next to the facts it describes.
import os from 'node:os'
import {
  buildSessionRecapPrompt,
  parseSessionRecapAnswer
} from '../../../shared/fleet/session-recap/session-recap-prompt'
import type {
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

export type SessionRecapHost = {
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

// Orca's generic one-answer text task, as the task summary uses it; each chat gets its own lane.
const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const TIMEOUT_MS = 75_000
const cwd = os.homedir()

export class SessionRecapUserError extends Error {}

export async function summarizeSession(
  host: SessionRecapHost,
  input: SessionRecapSummarizeInput,
  signal?: AbortSignal
): Promise<SessionRecapRecord> {
  const { model } = await readSessionRecapConfig()
  if (model === 'off') {
    throw new SessionRecapUserError('Recap summaries are off.')
  }
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new SessionRecapUserError(localEnv.error)
  }
  const lane = `fleet-session-recap:${input.sessionId}`
  // A newer summary of the same chat replaces one still running.
  cancelLocalGeneration(OPERATION, cwd, lane)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, lane)
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const result = await runGenerationRequest({
      params: { agentId: AGENT, model },
      prompt: buildSessionRecapPrompt(input),
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new SessionRecapUserError(result.error)
    }
    const answer = parseSessionRecapAnswer(result.rawOutput)
    if (!answer) {
      throw new SessionRecapUserError(`${result.agentLabel ?? 'The agent'} gave no usable recap.`)
    }
    return await saveSessionRecapSummary(input.sessionId, input.facts, {
      ...answer,
      model,
      at: Date.now(),
      cursor: input.cursor
    })
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
