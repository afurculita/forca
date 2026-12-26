// Codex chats meet the agent rules where Codex asks (Ask and Auto): a command or file-change
// approval a rule decides is answered at once, without a card. The answer must come at once, so it
// is read from memory, which the Codex launch warms (codex-agent-rules-file.ts). In Full access Codex never asks;
// its deny rules go into Codex's own rules file instead (codex-agent-rules-file.ts).
import {
  codexCommandAgentRuleRequest,
  codexFileChangeAgentRuleRequest
} from '../../../shared/fleet/agent-rules/agent-rules-normalize'
import type { AgentRuleMatch } from '../../../shared/fleet/agent-rules/agent-rules-types'
import { unwrapShell } from '../../bots/look-around/bot-look-around-shell-syntax'
import { agentRuleAnswerNow, noteAgentRuleInChat } from './agent-rules-answer'

const COMMAND_APPROVAL = 'item/commandExecution/requestApproval'
const FILE_CHANGE_APPROVAL = 'item/fileChange/requestApproval'
const ANNOUNCED_LIMIT = 500

/** Files each announced file-change item touches: newer Codex names none in the approval itself. */
const announced = new Map<string, string[]>()

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

/** Remembers the files of a file-change item when Codex announces it. */
export function observeCodexAgentRuleItem(
  sessionId: string,
  method: string,
  params: unknown
): void {
  if (method !== 'item/started') {
    return
  }
  const item = record(record(params)?.item)
  if (item?.type !== 'fileChange' || typeof item.id !== 'string' || !Array.isArray(item.changes)) {
    return
  }
  const paths = item.changes
    .map((change) => record(change)?.path)
    .filter((path): path is string => typeof path === 'string' && path.length > 0)
  announced.set(`${sessionId}:${item.id}`, paths)
  if (announced.size > ANNOUNCED_LIMIT) {
    announced.delete(announced.keys().next().value ?? '')
  }
}

function ruleFor(
  method: string,
  params: unknown,
  sessionId: string,
  cwd: string | null
): AgentRuleMatch | null {
  const fields = record(params)
  if (method === COMMAND_APPROVAL) {
    // A managed checkpoint needs a person's fresh answer; stdin to a running command is not a command.
    const kind = fields?.kind
    if ((kind !== undefined && kind !== 'command') || typeof fields?.command !== 'string') {
      return null
    }
    const command = unwrapShell(fields.command)
    return agentRuleAnswerNow(codexCommandAgentRuleRequest({ ...fields, command }, cwd))
  }
  if (method === FILE_CHANGE_APPROVAL) {
    const itemId = typeof fields?.itemId === 'string' ? fields.itemId : ''
    const paths = announced.get(`${sessionId}:${itemId}`) ?? []
    return agentRuleAnswerNow(codexFileChangeAgentRuleRequest(params, cwd, paths))
  }
  return null
}

/** Codex's reply when a rule decides this approval; null leaves it to the person. */
export function codexAgentRuleReply(
  request: { method: string; params?: unknown },
  sessionId: string,
  cwd: string | null
): { decision: 'accept' | 'decline' } | null {
  const match = ruleFor(request.method, request.params, sessionId, cwd)
  if (!match || match.decision === 'ask') {
    return null
  }
  const decision = match.decision === 'allow' ? 'accept' : 'decline'
  const offered = record(request.params)?.availableDecisions
  if (Array.isArray(offered) && offered.length > 0 && !offered.includes(decision)) {
    return null
  }
  noteAgentRuleInChat(sessionId, match)
  return { decision }
}
