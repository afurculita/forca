// One tool-free run of the person's default text agent (the one that writes commit messages),
// on this computer, in an empty folder of its own, for the nightly reflect.
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runGenerationRequest } from '../text-generation/agent-generation-request'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../text-generation/execution/commit-message-agent-environment'
import { spawnSourceControlAgent } from '../text-generation/execution/source-control-agent-launch'
import { resolveCommitMessageSettings } from '../text-generation/commit-message-text-generation'

/** A day of chats is a long prompt; give the agent ten minutes, as bot tidy-up does. */
const REFLECT_TIMEOUT_MS = 10 * 60_000

/** One folder for every run, so the agent reads no project. Its own sessions there are skipped. */
export const reflectFolder = (): string => join(tmpdir(), 'orca-memory-reflect')

export type ReflectGenerate = (
  prompt: string
) => Promise<{ ok: true; text: string; agent: string } | { ok: false; error: string }>

export function reflectGenerator(deps: {
  getSettings: () => Parameters<typeof resolveCommitMessageSettings>[0]
  getResolvers: () => CommitMessageAgentEnvironmentResolvers | undefined
}): ReflectGenerate {
  return async (prompt) => {
    const resolved = resolveCommitMessageSettings(deps.getSettings())
    if (!resolved.ok) {
      return { ok: false, error: resolved.error }
    }
    // The commit message's own instructions are not for this task.
    const params = { ...resolved.params, customPrompt: undefined }
    const prepared = await prepareLocalCommitMessageAgentEnv(params.agentId, deps.getResolvers())
    if (!prepared.ok) {
      return { ok: false, error: prepared.error }
    }
    const cwd = reflectFolder()
    await mkdir(cwd, { recursive: true })
    const result = await runGenerationRequest({
      params,
      prompt,
      target: {
        kind: 'local',
        cwd,
        laneId: randomUUID(),
        ...(prepared.env ? { env: prepared.env } : {})
      },
      operation: 'memory-reflect',
      spawnAgent: spawnSourceControlAgent,
      timeoutMs: REFLECT_TIMEOUT_MS
    })
    return result.success
      ? { ok: true, text: result.rawOutput, agent: result.agentLabel ?? params.agentId }
      : { ok: false, error: result.error }
  }
}
