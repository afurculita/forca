// Forca fork: an AI summary of one Asana, Local or Custom task, written by the agent the user
// picked for branch names (the same choice Orca's Jira title helper uses).
import os from 'node:os'
import type { FleetTask, TaskComment } from '../../../../shared/fleet/trackers/tracker-types'
import {
  buildFleetTaskSummaryPrompt,
  cleanFleetTaskSummary
} from '../../../../shared/fleet/trackers/fleet-task-summary-prompt'
import { LOCAL_COMMIT_MESSAGE_HOST_KEY } from '../../../../shared/source-control/ai/generation/commit-message-host-key'
import { resolveCommitMessageSettings } from '../../../text-generation/commit-message-text-generation'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../../text-generation/execution/commit-message-agent-environment'
import { cancelLocalGeneration } from '../../../text-generation/execution/source-control-generation-lanes'
import { spawnSourceControlAgent } from '../../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../../text-generation/agent-generation-request'
import { TrackerUserError } from '../tracker-adapter'

export type FleetTaskSummaryHost = {
  getSettings: () => Parameters<typeof resolveCommitMessageSettings>[0]
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
}

// Orca's generic one-answer text task; its own lane keeps it apart from any other user of it.
const OPERATION = 'bot-suggestions'
const LANE = 'fleet-task-summary'
const cwd = os.homedir()

export async function summarizeFleetTask(
  host: FleetTaskSummaryHost,
  task: FleetTask,
  comments: TaskComment[],
  signal?: AbortSignal
): Promise<{ summary: string; agentLabel?: string }> {
  const resolved = resolveCommitMessageSettings(
    host.getSettings(),
    LOCAL_COMMIT_MESSAGE_HOST_KEY,
    'branchName',
    null
  )
  if (!resolved.ok) {
    throw new TrackerUserError(resolved.error)
  }
  const localEnv = await prepareLocalCommitMessageAgentEnv(
    resolved.params.agentId,
    host.getAgentEnvironment()
  )
  if (!localEnv.ok) {
    throw new TrackerUserError(localEnv.error)
  }
  // A new summary replaces one still running, so a fast reader never waits on an old task.
  cancelLocalGeneration(OPERATION, cwd, LANE)
  const cancel = (): void => cancelLocalGeneration(OPERATION, cwd, LANE)
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const result = await runGenerationRequest({
      params: resolved.params,
      prompt: buildFleetTaskSummaryPrompt(task, comments),
      target: { kind: 'local', cwd, laneId: LANE, ...(localEnv.env ? { env: localEnv.env } : {}) },
      operation: OPERATION,
      spawnAgent: spawnSourceControlAgent
    })
    if (!result.success) {
      throw new TrackerUserError(result.error)
    }
    const summary = cleanFleetTaskSummary(result.rawOutput)
    if (!summary) {
      throw new TrackerUserError(`${result.agentLabel ?? 'The agent'} returned an empty summary.`)
    }
    return { summary, ...(result.agentLabel ? { agentLabel: result.agentLabel } : {}) }
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
