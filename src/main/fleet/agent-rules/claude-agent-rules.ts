// Claude chats meet the agent rules twice: an SDK PreToolUse hook denies in every mode (Full access
// too, as hooks run before Claude's own permission check), and canUseTool allows when Claude would
// ask. The hook never allows: that would also skip Claude's own deny rules.
import type {
  HookCallback,
  Options as ClaudeAgentSdkOptions,
  PermissionResult
} from '@anthropic-ai/claude-agent-sdk'
import { claudeAgentRuleRequest } from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import {
  agentRuleAnswer,
  agentRuleAnswerNow,
  agentRuleDenyReason,
  noteAgentRuleInChat
} from './agent-rules-answer'
import {
  claudePauseGate,
  CLAUDE_PAUSE_HOOK_TIMEOUT_S
} from '../session-pause/session-pause-claude-gate'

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
  return async (input, _toolUseId, { signal }) => {
    if (input.hook_event_name !== 'PreToolUse') {
      return {}
    }
    const paused = await claudePauseGate(sessionId, signal)
    if (paused) {
      return paused
    }
    const cwd = input.cwd || launchCwd
    if (cwd) {
      rememberFolder(sessionId, cwd)
    }
    const match = await agentRuleAnswer(
      claudeAgentRuleRequest(input.tool_name, input.tool_input, cwd)
    )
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
      PreToolUse: [
        ...(hooks?.PreToolUse ?? []),
        { hooks: [denyHook(sessionId, cwd)], timeout: CLAUDE_PAUSE_HOOK_TIMEOUT_S }
      ]
    }
  }
}

/**
 * canUseTool's answer: a rule's when one decides the call Claude asks about, else the card's. Read
 * from memory, so a card with no rule shows at once: the PreToolUse hook just loaded the rules and
 * this folder's project for this same call.
 */
export function withClaudeAgentRules<Card>(
  sessionId: string,
  toolName: string,
  input: Record<string, unknown>,
  echoed: { toolUseID?: string },
  ask: () => Promise<Card>
): Promise<PermissionResult | Card> {
  const cwd = folders.get(sessionId) ?? null
  const match = agentRuleAnswerNow(claudeAgentRuleRequest(toolName, input, cwd))
  if (!match || match.decision === 'ask') {
    return ask()
  }
  noteAgentRuleInChat(sessionId, match)
  return Promise.resolve(
    match.decision === 'allow'
      ? { behavior: 'allow', updatedInput: input, ...echoed }
      : { behavior: 'deny', message: agentRuleDenyReason(match), ...echoed }
  )
}
