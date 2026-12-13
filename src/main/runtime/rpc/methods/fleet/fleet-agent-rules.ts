// Forca fork: agentRules.* — the allow / ask / deny rules every agent on this host meets, for all
// projects or one (fleet/plans/agent-rules-sandbox.md). Only a person may change them: an agent's
// own CLI could otherwise allow itself anything.
import { getRepoDialableSshTargetId } from '../../../../../shared/execution-host/execution-host'
import {
  AgentRulesChange,
  AgentRulesTarget
} from '../../../../../shared/rpc-contract/fleet/fleet-agent-rules-params'
import { agentRulesToImport } from '../../../../../shared/fleet/agent-rules/agent-rules-config'
import {
  emptyAgentRuleLists,
  type AgentRuleChangeResult,
  type AgentRuleLists,
  type AgentRuleScope
} from '../../../../../shared/fleet/agent-rules/agent-rules-types'
import {
  claudePermissionRulesPath,
  readClaudePermissionRulesFile
} from '../../../../claude/permission-rules/claude-permission-rules-store'
import {
  changeAgentRules,
  readAgentRulesConfig
} from '../../../../fleet/agent-rules/agent-rules-store'
import { isPersonRpcCaller } from '../../callers/rpc-caller-identity'
import { defineMethod, InvalidArgumentError, notShared, type RpcContext } from '../../core'

type Target = { scope: AgentRuleScope; repo?: string }
type Project = { repo: string; path: string }

const PERSON_ONLY =
  "An agent can't change the rules agents follow. Change them in Forca Settings > Agents."

/** The project a target names on this host; null for all projects, 'remote' for an SSH project. */
async function resolveProject(
  target: Target,
  { runtime }: RpcContext
): Promise<Project | null | 'remote'> {
  if (target.scope === 'all' || !target.repo) {
    return null
  }
  const repo = await runtime.showRepo(target.repo)
  // An SSH project's agents run on the SSH machine, which reads its own rules.
  return getRepoDialableSshTargetId(repo) ? 'remote' : { repo: repo.id, path: repo.path }
}

function listsFor(project: Project | null): AgentRuleLists {
  const config = readAgentRulesConfig()
  const lists = project ? config.projects[project.repo] : config.all
  return lists ? { allow: lists.allow, ask: lists.ask, deny: lists.deny } : emptyAgentRuleLists()
}

function assertPerson(context: RpcContext): void {
  if (!isPersonRpcCaller(context)) {
    throw new InvalidArgumentError(PERSON_ONLY)
  }
}

export const FLEET_AGENT_RULES_METHODS = [
  defineMethod({
    name: 'agentRules.read',
    ...notShared('workspace'),
    params: AgentRulesTarget,
    handler: async (params, context): Promise<{ rules: AgentRuleLists | null }> => {
      const project = await resolveProject(params, context)
      return { rules: project === 'remote' ? null : listsFor(project) }
    }
  }),
  defineMethod({
    name: 'agentRules.change',
    ...notShared('workspace'),
    params: AgentRulesChange,
    handler: async (params, context): Promise<AgentRuleChangeResult> => {
      assertPerson(context)
      const project = await resolveProject(params, context)
      if (project === 'remote') {
        return { ok: false, reason: 'unsupported-repo', rules: null }
      }
      const result = await changeAgentRules({
        project,
        list: params.list,
        action: params.action,
        rule: params.rule
      })
      return result.ok
        ? { ok: true, rules: result.rules }
        : { ok: false, reason: result.reason, rules: listsFor(project) }
    }
  }),
  defineMethod({
    name: 'agentRules.importClaude',
    ...notShared('workspace'),
    params: AgentRulesTarget,
    handler: async (
      params,
      context
    ): Promise<{ ok: true; imported: number; rules: AgentRuleLists } | AgentRuleChangeResult> => {
      assertPerson(context)
      const project = await resolveProject(params, context)
      if (project === 'remote') {
        return { ok: false, reason: 'unsupported-repo', rules: null }
      }
      // Claude's own files stay as they are; Claude keeps reading them.
      const files = project
        ? (['project', 'project-local'] as const).map((scope) =>
            claudePermissionRulesPath(scope, { repoPath: project.path })
          )
        : [claudePermissionRulesPath('user')]
      const claude = files.map((path) => readClaudePermissionRulesFile(path).rules)
      let imported = 0
      for (const { list, rule } of agentRulesToImport(listsFor(project), claude)) {
        const result = await changeAgentRules({ project, list, action: 'add', rule })
        imported += result.ok ? 1 : 0
      }
      return { ok: true, imported, rules: listsFor(project) }
    }
  })
]
