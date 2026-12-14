// ACP chats (Gemini, OpenCode, Goose…) meet the agent rules on every permission request, Full
// access too, since Forca answers for the agent there. A rule picks the agent's own one-time
// option; it never picks an "always" option, which the agent would remember on its own.
import type {
  RequestPermissionRequest,
  RequestPermissionResponse
} from '../../acp/generated/acp-protocol.generated'
import type { AcpPermissionHandler } from '../../acp/protocol/acp-permission-requests'
import * as childState from '../../acp/session/children/acp-structured-child'
import { acpAgentRuleRequest } from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import { agentRuleAnswer, noteAgentRuleInChat } from './agent-rules-answer'

/** The reply when a rule decides this request; null leaves it to Full access or the person. */
export async function acpAgentRuleResponse(
  agent: string,
  sessionId: string,
  cwd: string | null,
  request: RequestPermissionRequest
): Promise<RequestPermissionResponse | null> {
  const match = await agentRuleAnswer(acpAgentRuleRequest(agent, request.toolCall, cwd))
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

/** A chat's permission handler with the rules first. Nobody-can-answer moments (Stop, a steer,
 *  teardown) and questions in a permission's shape (the dialect claims them) go straight to it.
 *  `withdrawals` is the chat's card-withdrawal counter: a request whose cards were withdrawn,
 *  or that was aborted, while its rules were read is cancelled, as the handler itself would. */
export function withAcpAgentRules(
  session: () => childState.AcpStructuredChild | null,
  answer: AcpPermissionHandler,
  withdrawals: () => number
): AcpPermissionHandler {
  return (request, context) => {
    const child = session()
    if (
      !childState.isAcpReadySession(child) ||
      !child.turns?.acceptsRequests ||
      child.spec.dialect.request?.('session/request_permission', request)
    ) {
      return answer(request, context)
    }
    const generation = withdrawals()
    return acpAgentRuleResponse(child.spec.agent, child.sessionId, child.cwd, request).then(
      (ruled): RequestPermissionResponse | Promise<RequestPermissionResponse> => {
        if (context.signal.aborted || withdrawals() !== generation || session() !== child) {
          return { outcome: { outcome: 'cancelled' } }
        }
        return ruled ?? answer(request, context)
      }
    )
  }
}
