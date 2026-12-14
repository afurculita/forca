// Forca fork: the subagent cards' summary call. It runs the Claude CLI on Haiku the way chat naming,
// the session recap and "Find icons" do (same sign-in, same environment), one lane per subagent.
import os from 'node:os'
import {
  buildSubagentSummaryPrompt,
  parseSubagentSummaryReply,
  type SubagentSummary,
  type SubagentSummaryRequest
} from '../../../shared/fleet/subagent-summary/subagent-summary-prompt'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'

export type SubagentSummaryHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const MODEL = 'haiku'
const TIMEOUT_MS = 60_000
const cwd = os.homedir()

export class SubagentSummaryUserError extends Error {}

/** One or two plain sentences on what a subagent is doing or found. */
export async function summarizeSubagent(
  host: SubagentSummaryHost,
  request: SubagentSummaryRequest,
  signal?: AbortSignal
): Promise<SubagentSummary | null> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new SubagentSummaryUserError(localEnv.error)
  }
  const lane = `fleet-subagent-summary:${request.agentId}`
  // A newer summary of the same subagent replaces the one still running.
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
      prompt: buildSubagentSummaryPrompt(request),
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new SubagentSummaryUserError(result.error)
    }
    return parseSubagentSummaryReply(result.rawOutput)
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
