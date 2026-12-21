// Forca fork: pulls tasks, decisions and the rest out of one call with Claude (Sonnet), tool-free,
// in an empty folder (fleet/plans/calls.md, phase 2). The answer waits in extract.json for review.
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runProcess } from '@orca/process-host'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import type { Repo } from '../../../shared/repository/repo-types'
import type { CallExtract } from '../../../shared/fleet/calls/call-items'
import {
  buildCallExtractPrompt,
  parseCallExtractReply
} from '../../../shared/fleet/calls/call-extract-prompt'
import { CALL_OWNER_YOU } from '../../../shared/fleet/calls/call-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { spawnSourceControlAgent } from '../../text-generation/execution/source-control-agent-launch'
import { runGenerationRequest } from '../../text-generation/agent-generation-request'
import { CallUserError, readCall, readCallsConfig, updateCall } from './calls-store'
import { readCallExtract, writeCallExtract } from './calls-extract-store'
import { currentDecisionsOf, openTasksOf, repoOf } from './call-project-context'

export type CallExtractHost = {
  getSettings: () => Partial<Pick<GlobalSettings, 'agentCmdOverrides'>>
  getAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
  listRepos: () => Repo[]
}

const AGENT = 'claude'
const MODEL = 'sonnet'
// A two-hour call is about 30k tokens in; Sonnet answers well within this.
const TIMEOUT_MS = 10 * 60_000

async function gitUserName(): Promise<string | null> {
  const result = await runProcess({
    program: 'git',
    args: ['config', '--global', 'user.name'],
    timeoutMs: 5000
  }).catch(() => null)
  if (!result || result.timedOut || result.code !== 0) {
    return null
  }
  return result.stdout.trim() || null
}

/** Runs the model on the call. Items already reviewed are replaced: run it again only to start over. */
export async function extractCall(
  host: CallExtractHost,
  root: string,
  id: string
): Promise<CallExtract> {
  const { meta, transcript } = await readCall(root, id)
  if (meta.owner === null) {
    throw new CallUserError('Say which project the call is about (or You) first.')
  }
  const previous = await readCallExtract(root, id)
  if (previous?.items.some((item) => item.applied)) {
    throw new CallUserError(
      'Some items of this call are already applied; pulling out again would lose that.'
    )
  }
  const repo = repoOf(host.listRepos(), meta.owner)
  if (meta.owner !== CALL_OWNER_YOU && !repo) {
    throw new CallUserError('That project is not in Orca on this host.')
  }
  const config = await readCallsConfig(root)
  const [openTasks, decisions, myName] = await Promise.all([
    repo ? openTasksOf(repo, host.listRepos) : Promise.resolve([]),
    repo ? currentDecisionsOf(repo) : Promise.resolve([]),
    config.myName ? Promise.resolve(config.myName) : gitUserName()
  ])
  const context = { meta, transcript, myName, openTasks, decisions, forProject: repo !== null }

  const localEnv = await prepareLocalCommitMessageAgentEnv(AGENT, host.getAgentEnvironment())
  if (!localEnv.ok) {
    throw new CallUserError(localEnv.error)
  }
  // An empty folder of its own: the model reads no project files while it reads the call.
  const cwd = join(tmpdir(), 'forca-call-extract')
  await mkdir(cwd, { recursive: true })
  const agentCommandOverride = host.getSettings().agentCmdOverrides?.[AGENT]?.trim()
  const result = await runGenerationRequest({
    params: {
      agentId: AGENT,
      model: MODEL,
      ...(agentCommandOverride ? { agentCommandOverride } : {})
    },
    prompt: buildCallExtractPrompt(context),
    target: {
      kind: 'local',
      cwd,
      laneId: `fleet-call-extract:${id}:${randomUUID()}`,
      ...(localEnv.env ? { env: localEnv.env } : {})
    },
    // Tool-free prose work, the same mode the nightly memory reflect runs in.
    operation: 'memory-reflect',
    spawnAgent: spawnSourceControlAgent,
    timeoutMs: TIMEOUT_MS
  })
  if (!result.success) {
    throw new CallUserError(result.error)
  }
  const parsed = parseCallExtractReply(result.rawOutput, context)
  if (!parsed) {
    throw new CallUserError('The model did not answer in the expected shape. Try again.')
  }
  const extract: CallExtract = {
    ...parsed,
    model: `${AGENT} ${MODEL}`,
    extractedAt: new Date().toISOString()
  }
  await writeCallExtract(root, id, extract)
  if (meta.state === 'assigned' || meta.state === 'new') {
    await updateCall(root, id, { state: 'extracted' })
  }
  return extract
}
