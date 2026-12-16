// Forca fork: names the sidebar's open tabs in 4 to 5 words. It runs the Claude CLI on Haiku the way
// the next-step buttons and chat naming do (same sign-in), one batch of tabs per call.
import os from 'node:os'
import {
  buildTabTitlesPrompt,
  parseTabTitlesReply,
  type TabTitlesRequest,
  type TabTitlesResult
} from '../../../shared/fleet/tab-titles/tab-titles-prompt'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'

export type TabTitlesHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const MODEL = 'haiku'
const TIMEOUT_MS = 60_000
const LANE = 'fleet-tab-titles'
const cwd = os.homedir()

export class TabTitlesUserError extends Error {}

export async function nameTabs(
  host: TabTitlesHost,
  request: TabTitlesRequest,
  signal?: AbortSignal
): Promise<TabTitlesResult> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new TabTitlesUserError(localEnv.error)
  }
  // The app sends one batch at a time, so a call never replaces another.
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, LANE)
  signal?.addEventListener('abort', cancel, { once: true })
  const agentCommandOverride = host.getSettings().agentCmdOverrides?.[AGENT]?.trim()
  try {
    const result = await runGenerationRequest({
      params: {
        agentId: AGENT,
        model: MODEL,
        ...(agentCommandOverride ? { agentCommandOverride } : {})
      },
      prompt: buildTabTitlesPrompt(request),
      target: { kind: 'local', cwd, laneId: LANE, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new TabTitlesUserError(result.error)
    }
    return parseTabTitlesReply(
      result.rawOutput,
      request.tabs.map((tab) => tab.id)
    )
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
