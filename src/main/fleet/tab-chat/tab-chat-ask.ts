// Forca fork: quick answers in the floating tab chat (fleet/plans/tab-chat.md). It runs the Claude
// CLI on Haiku the way chat naming and the subagent cards do (same sign-in, same environment),
// one lane per tab: a new question on the same tab replaces the one still running.
import os from 'node:os'
import {
  buildTabChatPrompt,
  parseTabChatReply,
  type TabChatAnswer,
  type TabChatAskRequest
} from '../../../shared/fleet/tab-chat/tab-chat-prompt'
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
const MODEL = 'haiku'
const TIMEOUT_MS = 90_000
const cwd = os.homedir()

export class TabChatUserError extends Error {}

export async function askTabChat(
  host: TabChatHost,
  request: TabChatAskRequest,
  signal?: AbortSignal
): Promise<TabChatAnswer> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new TabChatUserError(localEnv.error)
  }
  const lane = `fleet-tab-chat:${request.tabId}`
  cancelLocalGeneration(OPERATION, cwd, lane)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, lane)
  signal?.addEventListener('abort', cancel, { once: true })
  const agentCommandOverride = host.getSettings().agentCmdOverrides?.[AGENT]?.trim()
  try {
    const result = await runGenerationRequest({
      params: {
        agentId: AGENT,
        model: MODEL,
        ...(agentCommandOverride ? { agentCommandOverride } : {})
      },
      prompt: buildTabChatPrompt(request),
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new TabChatUserError(result.error)
    }
    const answer = parseTabChatReply(result.rawOutput)
    if (!answer) {
      throw new TabChatUserError('The model gave an empty answer.')
    }
    return answer
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
