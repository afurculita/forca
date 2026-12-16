// Forca fork: turns the next steps at the end of an agent's reply into buttons. It runs the Claude
// CLI on Haiku the way the subagent cards and chat naming do (same sign-in), one lane per chat.
import os from 'node:os'
import {
  buildNextStepsPrompt,
  parseNextStepsReply,
  type NextStepsRequest,
  type NextStepsResult
} from '../../../shared/fleet/next-steps/next-steps-prompt'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'

export type NextStepsHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const MODEL = 'haiku'
const TIMEOUT_MS = 60_000
const cwd = os.homedir()

export class NextStepsUserError extends Error {}

export async function suggestNextSteps(
  host: NextStepsHost,
  request: NextStepsRequest,
  signal?: AbortSignal
): Promise<NextStepsResult> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new NextStepsUserError(localEnv.error)
  }
  const lane = `fleet-next-steps:${request.sessionId}`
  // A newer reply in the same chat replaces the call still running.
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
      prompt: buildNextStepsPrompt(request),
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new NextStepsUserError(result.error)
    }
    return parseNextStepsReply(result.rawOutput)
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
