// Forca fork: the "Find icons" model call. It runs the Claude CLI on Haiku the way chat naming and
// the session recap do (same sign-in, same environment), one lane per project.
import os from 'node:os'
import {
  buildIconAiPrompt,
  parseIconAiReply,
  type IconAiPick,
  type IconAiRequest
} from '../../../shared/fleet/spaces-icons/icon-ai-pick'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'

export type IconAiHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

// Orca's generic one-answer text task, as the recap and task summary use it.
const OPERATION = 'bot-suggestions'
const AGENT = 'claude'
const MODEL = 'haiku'
const TIMEOUT_MS = 60_000
const cwd = os.homedir()

export class IconAiUserError extends Error {}

/** One icon and one emoji for a project, checked against the icons the app can draw. */
export async function pickIconWithAi(
  host: IconAiHost,
  request: IconAiRequest,
  signal?: AbortSignal
): Promise<IconAiPick | null> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new IconAiUserError(localEnv.error)
  }
  const lane = `fleet-icons:${request.repoId}`
  // Running "Find icons" again replaces this project's call still running.
  cancelLocalGeneration(OPERATION, cwd, lane)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, lane)
  signal?.addEventListener('abort', cancel, { once: true })
  // The user's own `claude` command, as chat naming uses it.
  const agentCommandOverride = host.getSettings().agentCmdOverrides?.[AGENT]?.trim()
  try {
    const result = await runGenerationRequest({
      params: {
        agentId: AGENT,
        model: MODEL,
        ...(agentCommandOverride ? { agentCommandOverride } : {})
      },
      prompt: buildIconAiPrompt(request),
      target: { kind: 'local', cwd, laneId: lane, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: TIMEOUT_MS
    })
    if (!result.success) {
      throw new IconAiUserError(result.error)
    }
    return parseIconAiReply(result.rawOutput, request.iconNames)
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
