import type {
  AgentJournalApprovalItem,
  AgentJournalMessageItem,
  AgentJournalPromptOption,
  AgentJournalQuestionItem,
  AgentJournalRenderItem
} from '../../agent-session/journal/agent-session-journal-types'
import {
  agentSessionPromptQuestions,
  legacyAgentSessionQuestionAnswers,
  type AgentSessionQuestionAnswer
} from '../../agent-session/requests/prompts/agent-session-question-answer'
import { describeToolInput } from '../../native-chat/tools/native-chat-tool-summary'
import type { ChatExportItem } from './chat-export-types'

/** Journal order: by sequence, then by place within the write that shares it. */
function compareJournalOrder(a: AgentJournalRenderItem, b: AgentJournalRenderItem): number {
  return a.sequence - b.sequence || (a.sequenceIndex ?? 0) - (b.sequenceIndex ?? 0)
}

function messageText(body: AgentJournalMessageItem): string {
  const parts: string[] = []
  for (const block of body.blocks) {
    if (block.type === 'text' && block.text.trim()) {
      parts.push(block.text)
    } else if (block.type === 'image-ref') {
      parts.push(`[image: ${block.alt || block.path || block.url || 'attached'}]`)
    }
  }
  return parts.join('\n\n').trim()
}

function senderName(body: AgentJournalMessageItem): string | undefined {
  const names = body.from?.senders.flatMap((sender) => (sender.name ? [sender.name] : []))
  return names && names.length > 0 ? names.join(', ') : undefined
}

function optionLabel(options: readonly AgentJournalPromptOption[], id: string): string {
  return options.find((option) => option.id === id)?.label ?? id
}

function approvalItem(body: AgentJournalApprovalItem, at: number): ChatExportItem {
  const { state, selectedOptionId, feedback } = body.resolution
  const picked = selectedOptionId ? optionLabel(body.options, selectedOptionId) : null
  const answer = picked && feedback?.trim() ? `${picked}: ${feedback.trim()}` : picked
  return {
    type: 'approval',
    title: body.displayName || body.title,
    answer: state === 'resolved' ? answer : null,
    status: state,
    at
  }
}

function answerText(
  answer: AgentSessionQuestionAnswer | undefined,
  options: readonly AgentJournalPromptOption[]
): string | null {
  if (!answer) {
    return null
  }
  const parts = answer.optionIds.map((id) => optionLabel(options, id))
  if (answer.other?.trim()) {
    parts.push(answer.other.trim())
  }
  return parts.length > 0 ? parts.join(', ') : null
}

function questionItems(body: AgentJournalQuestionItem, at: number): ChatExportItem[] {
  const { state, answers, selectedOptionId } = body.resolution
  const given =
    answers ??
    (selectedOptionId ? legacyAgentSessionQuestionAnswers(body, selectedOptionId) : null) ??
    []
  return agentSessionPromptQuestions(body).map((question) => ({
    type: 'question',
    question: question.question,
    answer:
      state === 'resolved'
        ? answerText(
            given.find((entry) => entry.questionId === question.id),
            question.options
          )
        : null,
    status: state,
    at
  }))
}

function exportItems(item: AgentJournalRenderItem): ChatExportItem[] {
  const body = item.body
  const at = item.observedAt
  switch (body.kind) {
    case 'message': {
      // Reasoning, tool echoes and system notices are internal rows the reader does not need.
      if (body.role !== 'user' && body.role !== 'assistant') {
        return []
      }
      const text = messageText(body)
      if (!text) {
        return []
      }
      const from = body.role === 'user' ? senderName(body) : undefined
      return [{ type: 'message', role: body.role, text, at, ...(from ? { from } : {}) }]
    }
    case 'tool-call':
      return [
        {
          type: 'tool',
          name: body.name,
          summary: describeToolInput(body.input),
          status: body.endedAs ?? body.state,
          at
        }
      ]
    case 'diff':
      return [{ type: 'files-changed', paths: body.paths ?? [body.path], at }]
    case 'approval':
      return [approvalItem(body, at)]
    case 'question':
      return questionItems(body, at)
    default:
      // Status rows, turn records and Orca cards are internal.
      return []
  }
}

/**
 * The rows a person reads in the chat, in order, from its journal. Only the chat's own agent
 * counts: a subagent's rows live in its own folded card, not in the conversation.
 */
export function chatExportItemsFromJournal(
  items: readonly AgentJournalRenderItem[]
): ChatExportItem[] {
  return items
    .filter((item) => item.agentId === undefined)
    .toSorted(compareJournalOrder)
    .flatMap(exportItems)
}
