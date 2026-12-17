// Forca fork: answering a Decide task: the answer becomes a comment, the task is done, and the chat
// that asked gets the answer as a message (fleet/plans/work-in-forca.md, phase C).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import { statusForEvent } from '../../../../../shared/fleet/trackers/fleet-auto-status'
import {
  askingChat,
  decisionAnswerComment,
  decisionAnswerMessage
} from '../../../../../shared/fleet/trackers/decision-answer'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'

/** This window's workspace where the chat is open, or null when none of its tabs shows it. */
export function chatWorktree(state: AppState, chatId: string): string | null {
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    if (tabs.some((t) => t.contentType === 'agent-session' && t.entityId === chatId)) {
      return worktreeId
    }
  }
  return null
}

export type DecisionAnswerOutcome = 'sent' | 'chat-closed' | 'no-chat' | 'not-sent'

async function tellChat(task: FleetTask, answer: string): Promise<DecisionAnswerOutcome> {
  const chatId = askingChat(task)
  if (!chatId) {
    return 'no-chat'
  }
  const worktreeId = chatWorktree(useAppStore.getState(), chatId)
  if (!worktreeId) {
    return 'chat-closed'
  }
  const result = await sendMessageToAgent({
    worktreeId,
    target: { kind: 'structured-session', sessionId: chatId },
    prompt: decisionAnswerMessage(task, answer)
  })
  return result.status === 'sent' || result.status === 'unconfirmed' ? 'sent' : 'not-sent'
}

function outcomeText(outcome: DecisionAnswerOutcome): string {
  switch (outcome) {
    case 'sent':
      return translate('fleet.decision.sent', 'Answered. The chat that asked has your answer.')
    case 'chat-closed':
      return translate(
        'fleet.decision.chatClosed',
        'Answered. The chat that asked is closed; the answer is saved on the task.'
      )
    case 'no-chat':
      return translate('fleet.decision.noChat', 'Answered. The answer is saved on the task.')
    case 'not-sent':
      return translate(
        'fleet.decision.notSent',
        'Answered, but the chat that asked could not take a message now. The answer is saved on the task.'
      )
  }
}

/** Saves the answer, closes the task and tells the chat. False when saving failed. */
export async function answerDecision(
  client: FleetTrackersClient,
  task: FleetTask,
  answer: string
): Promise<boolean> {
  const text = answer.trim()
  if (!text) {
    return false
  }
  try {
    await client.addComment(task.ref, decisionAnswerComment(text))
    const fields = await client.fields(task.ref.adapter, task.ref.sourceId).catch(() => null)
    const done = fields ? statusForEvent('done', fields.statuses) : null
    if (done) {
      await client.update(task.ref, { statusId: done.id })
    }
    notifyFleetTasksChanged()
  } catch (caught) {
    toast.error(
      translate('fleet.decision.failed', 'Could not save the answer: {{error}}', {
        error: errorText(caught)
      })
    )
    return false
  }
  const outcome = await tellChat(task, text).catch((): DecisionAnswerOutcome => 'not-sent')
  toast.success(outcomeText(outcome))
  return true
}
