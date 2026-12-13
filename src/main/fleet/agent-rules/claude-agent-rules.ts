// Claude chats meet the agent rules twice: an SDK PreToolUse hook denies in every mode (Full access
// too, as hooks run before Claude's own permission check), and canUseTool allows when Claude would
// ask. The hook never allows: that would also skip Claude's own deny rules.
import type {
  HookCallback,
  Options as ClaudeAgentSdkOptions,
  PermissionResult
} from '@anthropic-ai/claude-agent-sdk'
import { claudeAgentRuleRequest } from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import { agentRuleAnswer, agentRuleDenyReason, noteAgentRuleInChat } from './agent-rules-answer'

type ClaudeHooks = ClaudeAgentSdkOptions['hooks']

const FOLDER_LIMIT = 500
/** Each chat's launch folder, for canUseTool, which is not told where Claude runs. */
const folders = new Map<string, string>()

function rememberFolder(sessionId: string, cwd: string): void {
  folders.delete(sessionId)
  folders.set(sessionId, cwd)
  if (folders.size > FOLDER_LIMIT) {
    folders.delete(folders.keys().next().value ?? '')
  }
}

function denyHook(sessionId: string, launchCwd: string | null): HookCallback {
  return async (input) => {
    if (input.hook_event_name !== 'PreToolUse') {
      return {}
    }
    const cwd = input.cwd || launchCwd
    if (cwd) {
      rememberFolder(sessionId, cwd)
    }
    const match = agentRuleAnswer(claudeAgentRuleRequest(input.tool_name, input.tool_input, cwd))
    if (match?.decision !== 'deny') {
      return {}
    }
    noteAgentRuleInChat(sessionId, match)
    return {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: agentRuleDenyReason(match)
      }
    }
  }
}

/**
 * The launch's hooks with the rules' PreToolUse hook last, so a kept agent's hook ids (`hook_<n>`,
 * in option order) stay the same for the hooks before it. Always added, even with no rules yet, so
 * a rule saved later applies to a chat already running.
 */
export function withClaudeAgentRulesHook(
  hooks: ClaudeHooks,
  sessionId: string,
  cwd: string | null
): { hooks: NonNullable<ClaudeHooks> } {
  if (cwd) {
    rememberFolder(sessionId, cwd)
  }
  return {
    hooks: {
      ...hooks,
      PreToolUse: [...(hooks?.PreToolUse ?? []), { hooks: [denyHook(sessionId, cwd)] }]
    }
  }
}

/** canUseTool's answer when a rule decides the call Claude asks about; null shows the card. */
export function claudeAgentRulePermission(
  sessionId: string,
  toolName: string,
  input: Record<string, unknown>,
  echoed: { toolUseID?: string }
): PermissionResult | null {
  const cwd = folders.get(sessionId) ?? null
  const match = agentRuleAnswer(claudeAgentRuleRequest(toolName, input, cwd))
  if (!match || match.decision === 'ask') {
    return null
  }
  noteAgentRuleInChat(sessionId, match)
  return match.decision === 'allow'
    ? { behavior: 'allow', updatedInput: input, ...echoed }
    : { behavior: 'deny', message: agentRuleDenyReason(match), ...echoed }
}
