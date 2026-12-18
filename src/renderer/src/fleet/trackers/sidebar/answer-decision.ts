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
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { startPhaseChat } from './start-phase-chat'

/** This window's workspace where the chat is open, or null when none of its tabs shows it. */
export function chatWorktree(state: AppState, chatId: string): string | null {
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    if (tabs.some((t) => t.contentType === 'agent-session' && t.entityId === chatId)) {
      return worktreeId
    }
  }
  return null
}

export type DecisionAnswerOutcome = 'sent' | 'new-chat' | 'chat-closed' | 'no-chat' | 'not-sent'

/** The workspace on screen when it is in the project, else the project's main one. */
function projectWorktree(state: AppState, repoId: string): string | null {
  const worktrees = selectWorktreesByRepo(state)[repoId] ?? []
  if (worktrees.some((w) => w.id === state.activeWorktreeId)) {
    return state.activeWorktreeId
  }
  return (worktrees.find((w) => w.isMainWorktree) ?? worktrees[0])?.id ?? null
}

/**
 * The chat that asked has ended: a new chat on the open task the question came from gets the
 * answer in its first message (fleet/plans/task-keys-features.md, phase 5).
 */
async function answerInNewChat(
  client: FleetTrackersClient,
  task: FleetTask,
  answer: string
): Promise<boolean> {
  const origin = task.planning?.cameFrom
  if (!origin || origin.done !== false || origin.ref.adapter !== 'local') {
    return false
  }
  const worktreeId = projectWorktree(useAppStore.getState(), origin.ref.sourceId)
  return worktreeId
    ? startPhaseChat({
        target: client.target,
        worktreeId,
        ref: origin.ref,
        source: 'task_page',
        opening: decisionAnswerMessage(task, answer)
      })
    : false
}

async function tellChat(
  client: FleetTrackersClient,
  task: FleetTask,
  answer: string
): Promise<DecisionAnswerOutcome> {
  const chatId = askingChat(task)
  if (!chatId) {
    return 'no-chat'
  }
  const worktreeId = chatWorktree(useAppStore.getState(), chatId)
  if (!worktreeId) {
    return (await answerInNewChat(client, task, answer)) ? 'new-chat' : 'chat-closed'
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
    case 'new-chat':
      return translate(
        'fleet.decision.newChat',
        'Answered. The chat that asked is closed, so a new chat on the task it came from has your answer.'
      )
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
  const outcome = await tellChat(client, task, text).catch((): DecisionAnswerOutcome => 'not-sent')
  toast.success(outcomeText(outcome))
  return true
}
