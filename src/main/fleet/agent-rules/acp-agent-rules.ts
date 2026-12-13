// ACP chats (Gemini, OpenCode, Goose…) meet the agent rules on every permission request, Full
// access too, since Forca answers for the agent there. A rule picks the agent's own one-time
// option; it never picks an "always" option, which the agent would remember on its own.
import type {
  RequestPermissionRequest,
  RequestPermissionResponse
} from '../../acp/generated/acp-protocol.generated'
import { acpAgentRuleRequest } from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import { agentRuleAnswer, noteAgentRuleInChat } from './agent-rules-answer'

/** The reply when a rule decides this request; null leaves it to Full access or the person. */
export function acpAgentRuleResponse(
  agent: string,
  sessionId: string,
  cwd: string | null,
  request: RequestPermissionRequest
): RequestPermissionResponse | null {
  const match = agentRuleAnswer(acpAgentRuleRequest(agent, request.toolCall, cwd))
  if (!match || match.decision === 'ask') {
    return null
  }
  const kind = match.decision === 'allow' ? 'allow_once' : 'reject_once'
  const option = request.options.find((entry) => entry.kind === kind)
  if (!option) {
    // A deny with no one-time refusal on offer still never runs the call.
    return match.decision === 'deny' ? { outcome: { outcome: 'cancelled' } } : null
  }
  noteAgentRuleInChat(sessionId, match)
  return { outcome: { outcome: 'selected', optionId: option.optionId } }
}
