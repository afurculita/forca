// claudePermissionRules.*: Claude Code's allow / ask / deny rules in the settings files on this
// host, for the user's own settings or a project's. Managed settings are only ever read.
import { getRepoDialableSshTargetId } from '../../../../../shared/execution-host/execution-host'
import type {
  ClaudePermissionChangeResult,
  ClaudePermissionRulesRead,
  ClaudePermissionScope
} from '../../../../../shared/claude/permission-rules/claude-permission-rules'
import {
  ClaudePermissionRulesChange,
  ClaudePermissionRulesTarget
} from '../../../../../shared/rpc-contract/claude/claude-permission-rules-params'
import {
  changeClaudePermissionRule,
  claudePermissionRulesPath,
  readClaudeManagedPermissionRules,
  readClaudePermissionRulesFile
} from '../../../../claude/permission-rules/claude-permission-rules-store'
import { assertWslMoveRepoWritable } from '../../../../persistence/moving-wsl-projects/quiescence/wsl-move-scope-guard'
import { defineMethod, notShared, type RpcContext } from '../../core'

type Target = { scope: ClaudePermissionScope; repo?: string }

/** The file a target names, or null for a project this host does not hold on its own disk. */
async function resolvePath(
  target: Target,
  { runtime }: RpcContext,
  forWrite: boolean
): Promise<string | null> {
  if (target.scope === 'user' || !target.repo) {
    return claudePermissionRulesPath('user')
  }
  const repo = await runtime.showRepo(target.repo)
  // An SSH project's files live on the SSH machine, which this host does not read here.
  if (getRepoDialableSshTargetId(repo)) {
    return null
  }
  if (forWrite) {
    assertWslMoveRepoWritable(runtime.parts.host.requireStore(), repo)
  }
  return claudePermissionRulesPath(target.scope, { repoPath: repo.path })
}

export const CLAUDE_PERMISSION_RULES_READ_METHOD = defineMethod({
  name: 'claudePermissionRules.read',
  callers: { phone: 'refused', teammate: 'refused' },
  ...notShared('workspace'),
  params: ClaudePermissionRulesTarget,
  handler: async (params, context): Promise<ClaudePermissionRulesRead> => {
    const path = await resolvePath(params, context, false)
    return {
      file: path === null ? null : await readClaudePermissionRulesFile(path),
      managed: await readClaudeManagedPermissionRules()
    }
  }
})

export const CLAUDE_PERMISSION_RULES_CHANGE_METHOD = defineMethod({
  name: 'claudePermissionRules.change',
  callers: { phone: 'refused', teammate: 'refused' },
  ...notShared('workspace'),
  params: ClaudePermissionRulesChange,
  handler: async (params, context): Promise<ClaudePermissionChangeResult> => {
    const path = await resolvePath(params, context, true)
    if (path === null) {
      return { ok: false, reason: 'unsupported-repo', file: null }
    }
    return changeClaudePermissionRule(path, {
      list: params.list,
      action: params.action,
      rule: params.rule
    })
  }
})

export const CLAUDE_PERMISSION_RULES_METHODS = [
  CLAUDE_PERMISSION_RULES_READ_METHOD,
  CLAUDE_PERMISSION_RULES_CHANGE_METHOD
]
