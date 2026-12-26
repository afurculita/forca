// Claude Code in a terminal meets the agent rules through Forca's managed hooks, which wait for
// Forca's answer: PreToolUse (every call, every mode) for deny, and PermissionRequest (only when
// Claude would ask) for allow. Other terminal agents' hooks only report, so rules can't stop them.
import type { IncomingHttpHeaders, ServerResponse } from 'node:http'
import type { AgentHookSource } from '../../../shared/agent-hook-listener/transport/agent-hook-relay'
import { parseAgentHookJson } from '../../../shared/agent-hook-listener/request-body'
import { agentRulesConfigEmpty } from '../../../shared/fleet/agent-rules/agent-rules-config'
import { claudeAgentRuleRequest } from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import { CLAUDE_PERMISSION_REQUEST_DECISION } from '../../agent-hooks/server/claude/claude-permission-hook-hold'
import {
  AGENT_TOOL_DECISION_HEADER,
  CLAUDE_PRE_TOOL_USE_DECISION
} from '../../agent-hooks/tool-events/agent-tool-plugin-hooks'
import { agentRuleAnswer, agentRuleDenyReason } from './agent-rules-answer'
import { loadAgentRulesConfig } from './agent-rules-store'

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

function hookPayload(body: unknown): Record<string, unknown> | null {
  const raw = record(body)?.payload
  try {
    return record(typeof raw === 'string' ? parseAgentHookJson(raw) : raw)
  } catch {
    return null
  }
}

/** The hook's answer when a rule decides this call; null lets Orca answer as it always has. */
export async function terminalClaudeAgentRuleReply(
  source: AgentHookSource,
  body: unknown,
  headers: IncomingHttpHeaders
): Promise<string | null> {
  const decides = headers[AGENT_TOOL_DECISION_HEADER]
  const preToolUse = decides === CLAUDE_PRE_TOOL_USE_DECISION
  if (source !== 'claude' || (!preToolUse && decides !== CLAUDE_PERMISSION_REQUEST_DECISION)) {
    return null
  }
  if (agentRulesConfigEmpty(await loadAgentRulesConfig())) {
    return null
  }
  const hook = hookPayload(body)
  const event = hook?.hook_event_name
  const toolName = hook?.tool_name
  if (typeof toolName !== 'string' || event !== (preToolUse ? 'PreToolUse' : 'PermissionRequest')) {
    return null
  }
  const cwd = typeof hook?.cwd === 'string' ? hook.cwd : null
  const match = await agentRuleAnswer(
    claudeAgentRuleRequest(toolName, hook?.tool_input, cwd, 'claude-terminal')
  )
  if (!match || match.decision === 'ask') {
    return null
  }
  if (preToolUse) {
    // Allowing here would also skip Claude's own deny rules; PermissionRequest allows instead.
    return match.decision === 'deny'
      ? JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: 'deny',
            permissionDecisionReason: agentRuleDenyReason(match)
          }
        })
      : null
  }
  const decision =
    match.decision === 'allow'
      ? { behavior: 'allow' }
      : { behavior: 'deny', message: agentRuleDenyReason(match) }
  // Never updatedPermissions: a rule answers this one request only.
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } })
}

/** Answers the hook post when a rule decides it (true); false leaves the post to Orca. */
export async function respondWithAgentRule(
  res: ServerResponse,
  source: AgentHookSource,
  body: unknown,
  headers: IncomingHttpHeaders,
  accepted: unknown
): Promise<boolean> {
  // Status refused the event (a fenced or reused pane): its old agent gets no answers.
  const answer = accepted ? await terminalClaudeAgentRuleReply(source, body, headers) : null
  if (!answer) {
    return false
  }
  res.writeHead(200, { 'x-orca-tool-hooks': '1', 'content-type': 'application/json' })
  res.end(answer)
  return true
}
