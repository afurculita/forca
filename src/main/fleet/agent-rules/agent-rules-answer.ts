// What an agent seam does with a rule's answer: the reason an agent reads when a rule blocks a
// call, and the line the chat shows when a rule answers instead of the person.
import { writeInChat } from '../../bots/chats/bot-chat-status-line'
import type {
  AgentRuleMatch,
  AgentRuleRequest
} from '../../../shared/fleet/agent-rules/agent-rules-types'
import { matchAgentRulesHere, matchAgentRulesNow } from './agent-rules-for-cwd'

/** The rule that answers this call; a checker failure answers nothing, so the agent asks as usual. */
export async function agentRuleAnswer(request: AgentRuleRequest): Promise<AgentRuleMatch | null> {
  try {
    return await matchAgentRulesHere(request)
  } catch (error) {
    console.warn('[agent-rules] could not check a tool call', error)
    return null
  }
}

/** The same answer from memory, for a seam that must reply at once. */
export function agentRuleAnswerNow(request: AgentRuleRequest): AgentRuleMatch | null {
  try {
    return matchAgentRulesNow(request)
  } catch (error) {
    console.warn('[agent-rules] could not check a tool call', error)
    return null
  }
}

/** What the agent reads when a rule blocks its call. */
export function agentRuleDenyReason(match: AgentRuleMatch): string {
  return `Blocked by the rule \`${match.rule}\` set in Forca. Don't try to do the same thing another way; ask the user if you need it.`
}

/** "Allowed by rule …" or "Blocked by rule …" in the chat; ask rules write nothing. */
export function noteAgentRuleInChat(sessionId: string | undefined, match: AgentRuleMatch): void {
  if (match.decision === 'ask') {
    return
  }
  const verb = match.decision === 'allow' ? 'Allowed' : 'Blocked'
  writeInChat(
    sessionId,
    { kind: 'status', text: `${verb} by rule \`${match.rule}\`` },
    'agent-rule'
  )
}
