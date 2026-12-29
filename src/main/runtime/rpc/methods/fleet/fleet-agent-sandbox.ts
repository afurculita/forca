// Forca fork: agentRules.sandbox* — the macOS agent sandbox switch on this host
// (fleet/plans/agent-rules-sandbox.md, phase 2). Only a person may turn it off: an agent's own CLI
// could otherwise free itself.
import {
  AgentNetworkAllowSite,
  AgentNetworkLimitSet,
  AgentNetworkSiteChange,
  AgentRulesTarget,
  AgentSandboxPass,
  AgentSandboxRead,
  AgentSandboxSet
} from '../../../../../shared/rpc-contract/fleet/fleet-agent-rules-params'
import { getRepoDialableSshTargetId } from '../../../../../shared/execution-host/execution-host'
import { isPathInsideOrEqual } from '../../../../../shared/file-access/cross-platform-path'
import { AGENT_NETWORK_DEFAULT_SITES } from '../../../../../shared/fleet/agent-sandbox/agent-network-sites'
import {
  agentNetworkSitesFor,
  changeAgentNetworkSite,
  grantAgentSandboxPass,
  loadAgentSandboxSettings,
  setAgentNetworkLimit,
  setAgentSandboxEnabled,
  type AgentNetworkSiteChangeResult,
  type AgentSandboxSettings
} from '../../../../fleet/agent-sandbox/agent-sandbox-store'
import { ensureAgentNetworkProxy } from '../../../../fleet/agent-sandbox/agent-network-keeper'
import { agentNetworkSessionCwd } from '../../../../fleet/agent-sandbox/agent-network-sessions'
import { mainCheckoutFolder } from '../../../../fleet/agent-rules/agent-rules-for-cwd'
import { noteInChat } from '../../../../bots/chats/bot-chat-status-line'
import { getStructuredAgentSessionHost } from '../../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { defineMethod, InvalidArgumentError, notShared, type RpcContext } from '../../core'

type SandboxState = {
  enabled: boolean
  supported: boolean
  limitNetwork: boolean
  /** Sites every sandboxed agent may reach, shown read-only. Each agent adds its own API hosts. */
  defaultSites: readonly string[]
}

const supported = (): boolean => process.platform === 'darwin'

const stateOf = (settings: AgentSandboxSettings): SandboxState => ({
  enabled: settings.enabled,
  supported: supported(),
  limitNetwork: settings.limitNetwork,
  defaultSites: AGENT_NETWORK_DEFAULT_SITES
})

type Target = { scope: 'all' | 'project'; repo?: string }
type Project = { repo: string; path: string }

/** The project a target names on this host; null for all projects, 'remote' for an SSH project. */
async function projectOf(
  target: Target,
  { runtime }: RpcContext
): Promise<Project | null | 'remote'> {
  if (target.scope === 'all' || !target.repo) {
    return null
  }
  const repo = await runtime.showRepo(target.repo)
  // An SSH project's agents run on the SSH machine, which keeps its own list.
  return getRepoDialableSshTargetId(repo) ? 'remote' : { repo: repo.id, path: repo.path }
}

/** The local project a folder belongs to (the deepest match), or null. */
async function projectForCwd(cwd: string, { runtime }: RpcContext): Promise<Project | null> {
  const main = await mainCheckoutFolder(cwd).catch(() => null)
  const matches = runtime.parts.catalog
    .listRepos()
    .filter((repo) => !getRepoDialableSshTargetId(repo))
    .filter(
      (repo) =>
        isPathInsideOrEqual(repo.path, cwd) ||
        (main !== null && isPathInsideOrEqual(repo.path, main))
    )
    .sort((a, b) => b.path.length - a.path.length)
  const repo = matches[0]
  return repo ? { repo: repo.id, path: repo.path } : null
}

function assertPerson(context: RpcContext): void {
  if (!isPersonRpcCaller(context)) {
    throw new InvalidArgumentError(
      "An agent can't change the sandbox. Change it in Forca Settings > Agents."
    )
  }
}

export const FLEET_AGENT_SANDBOX_METHODS = [
  defineMethod({
    name: 'agentRules.sandbox',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentSandboxRead,
    handler: async (): Promise<SandboxState> => stateOf(await loadAgentSandboxSettings(true))
  }),
  defineMethod({
    name: 'agentRules.setSandbox',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentSandboxSet,
    handler: async (params, context): Promise<SandboxState> => {
      assertPerson(context)
      const settings = await setAgentSandboxEnabled(params.enabled)
      if (settings.enabled && settings.limitNetwork) {
        await ensureAgentNetworkProxy()
      }
      return stateOf(settings)
    }
  }),
  defineMethod({
    name: 'agentRules.setNetworkLimit',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentNetworkLimitSet,
    handler: async (params, context): Promise<SandboxState> => {
      assertPerson(context)
      const settings = await setAgentNetworkLimit(params.limitNetwork)
      // Choose the filter's port now, so the next agent start already has it.
      if (settings.enabled && settings.limitNetwork) {
        await ensureAgentNetworkProxy()
      }
      return stateOf(settings)
    }
  }),
  defineMethod({
    name: 'agentRules.sites',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentRulesTarget,
    handler: async (params, context): Promise<{ sites: string[] | null }> => {
      const project = await projectOf(params, context)
      if (project === 'remote') {
        return { sites: null }
      }
      return {
        sites: agentNetworkSitesFor(await loadAgentSandboxSettings(true), project?.repo ?? null)
      }
    }
  }),
  defineMethod({
    name: 'agentRules.changeSite',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentNetworkSiteChange,
    handler: async (
      params,
      context
    ): Promise<
      AgentNetworkSiteChangeResult | { ok: false; reason: 'unsupported-repo'; sites: null }
    > => {
      assertPerson(context)
      const project = await projectOf(params, context)
      if (project === 'remote') {
        return { ok: false, reason: 'unsupported-repo', sites: null }
      }
      return changeAgentNetworkSite({
        project,
        action: params.action,
        site: params.site
      })
    }
  }),
  defineMethod({
    // "Allow this site" on a chat's blocked-site line: the chat's project may reach it from now on.
    // New connections pass at once; the agent doesn't restart.
    name: 'agentRules.allowSite',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentNetworkAllowSite,
    handler: async (params, context): Promise<{ ok: true; scope: 'all' | 'project' }> => {
      assertPerson(context)
      const cwd = await agentNetworkSessionCwd(params.sessionId)
      const project = cwd ? await projectForCwd(cwd, context) : null
      const result = await changeAgentNetworkSite({
        project,
        action: 'add',
        site: params.host
      })
      if (!result.ok && result.reason === 'invalid-site') {
        throw new InvalidArgumentError('This is not a website Forca can allow.')
      }
      noteInChat(
        params.sessionId,
        project
          ? `Agents in this project can now reach ${params.host}. Ask the agent to try again.`
          : `Agents in every project can now reach ${params.host}. Ask the agent to try again.`
      )
      return { ok: true, scope: project ? 'project' : 'all' }
    }
  }),
  defineMethod({
    // The chat's agent stops now and its next turn starts once without the sandbox. Phase 1's
    // deny rules still apply to that turn.
    name: 'agentRules.sandboxPass',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: AgentSandboxPass,
    handler: async (params, context): Promise<{ ok: true }> => {
      assertPerson(context)
      await grantAgentSandboxPass(params.sessionId)
      await getStructuredAgentSessionHost()
        ?.releaseIdleSession(params.sessionId, true)
        .catch((error: unknown) => console.warn('[agent-sandbox] could not stop the agent', error))
      noteInChat(
        params.sessionId,
        'The next turn runs outside the sandbox, once. Ask the agent to try again.'
      )
      return { ok: true }
    }
  })
]
