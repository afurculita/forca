// Forca fork: quick answers in the floating tab chat (fleet/plans/tab-chat.md). It runs the Claude
// CLI on Haiku the way chat naming and the subagent cards do (same sign-in, same environment),
// one lane per tab: a new question on the same tab replaces the one still running.
import os from 'node:os'
import {
  buildTabChatPrompt,
  parseTabChatReply,
  type TabChatAnswer,
  type TabChatAskRequest,
  type TabChatModel
} from '../../../shared/fleet/tab-chat/tab-chat-prompt'
import {
  buildEnglishLinePrompt,
  parseEnglishLineReply,
  type EnglishLineAnswer,
  type EnglishLineRequest
} from '../../../shared/fleet/tab-chat/english-line-prompt'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'

export type TabChatHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const MODEL: TabChatModel = 'haiku'
const TIMEOUT_MS = 90_000
const cwd = os.homedir()

export class TabChatUserError extends Error {}

export async function askTabChat(
  host: TabChatHost,
  request: TabChatAskRequest,
  signal?: AbortSignal
): Promise<TabChatAnswer> {
  const raw = await runHaiku(
    host,
    `fleet-tab-chat:${request.tabId}`,
    buildTabChatPrompt(request),
    signal,
    request.model
  )
  const answer = parseTabChatReply(raw)
  if (!answer) {
    throw new TabChatUserError('The model gave an empty answer.')
  }
  return answer
}

/** The English line in terminals (step 4): one command, or "this needs several steps". */
export async function askEnglishLine(
  host: TabChatHost,
  request: EnglishLineRequest,
  signal?: AbortSignal
): Promise<EnglishLineAnswer> {
  const raw = await runHaiku(
    host,
    `fleet-english-line:${request.laneId}`,
    buildEnglishLinePrompt(request),
    signal
  )
  const answer = parseEnglishLineReply(raw)
  if (!answer) {
    throw new TabChatUserError('The model did not answer with a command.')
  }
  return answer
}

/** One Haiku call on a lane; the reading view's layout plan uses it too. */
export async function runHaiku(
  host: TabChatHost,
  lane: string,
  prompt: string,
  signal?: AbortSignal,
  model: TabChatModel = MODEL
): Promise<string> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new TabChatUserError(localEnv.error)
  }
  // A new question on the same lane replaces the one still running.
  cancelLocalGeneration(OPERATION, cwd, lane)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, lane)
  signal?.addEventListener('abort', cancel, { once: true })
  const agentCommandOverride = host.getSettings().agentCmdOverrides?.[AGENT]?.trim()
  try {
    const result = await runGenerationRequest({
      params: {
        agentId: AGENT,
        model,
        ...(agentCommandOverride ? { agentCommandOverride } : {})
      },
      prompt,
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new TabChatUserError(result.error)
    }
    return result.rawOutput
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
