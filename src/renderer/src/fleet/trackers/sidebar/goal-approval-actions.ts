// Forca fork: approve a draft goal, or send it back to the chat that planned it with a note
// (fleet/plans/work-in-forca.md, phase D).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { sendBackMessage } from '../../../../../shared/fleet/trackers/goal-approval'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'
import { forgetFleetGoals } from '../task-page/use-fleet-goals'
import { chatWorktree } from './answer-decision'

async function saveApproval(
  client: FleetTrackersClient,
  goal: FleetGoal,
  change: { approval: 'approved' } | { approval: 'draft'; sentBack: string }
): Promise<boolean> {
  try {
    await client.saveGoal({ id: goal.id, ...change })
  } catch (caught) {
    toast.error(
      translate('fleet.goalApproval.failed', 'Could not save the plan: {{error}}', {
        error: errorText(caught)
      })
    )
    return false
  }
  forgetFleetGoals()
  notifyFleetTasksChanged()
  return true
}

export async function approveGoal(client: FleetTrackersClient, goal: FleetGoal): Promise<void> {
  if (await saveApproval(client, goal, { approval: 'approved' })) {
    toast.success(
      translate(
        'fleet.goalApproval.approved',
        'Approved. Start the first phase when you are ready.'
      )
    )
  }
}

type SendBackOutcome = 'sent' | 'chat-closed' | 'no-chat' | 'not-sent'

async function tellPlanChat(goal: FleetGoal, note: string): Promise<SendBackOutcome> {
  if (!goal.planChat) {
    return 'no-chat'
  }
  const worktreeId = chatWorktree(useAppStore.getState(), goal.planChat)
  if (!worktreeId) {
    return 'chat-closed'
  }
  const result = await sendMessageToAgent({
    worktreeId,
    target: { kind: 'structured-session', sessionId: goal.planChat },
    prompt: sendBackMessage(goal, note)
  })
  return result.status === 'sent' || result.status === 'unconfirmed' ? 'sent' : 'not-sent'
}

function sendBackText(outcome: SendBackOutcome): string {
  switch (outcome) {
    case 'sent':
      return translate(
        'fleet.goalApproval.sent',
        'Sent back. The chat that planned it has your note.'
      )
    case 'chat-closed':
      return translate(
        'fleet.goalApproval.chatClosed',
        'Sent back. The chat that planned it is closed; the note is saved on the plan.'
      )
    case 'no-chat':
      return translate('fleet.goalApproval.noChat', 'Sent back. The note is saved on the plan.')
    case 'not-sent':
      return translate(
        'fleet.goalApproval.notSent',
        'Sent back, but the chat that planned it could not take a message now. The note is saved on the plan.'
      )
  }
}

/** Keeps the goal a draft with the note, and tells the planning chat. False when saving failed. */
export async function sendGoalBack(
  client: FleetTrackersClient,
  goal: FleetGoal,
  note: string
): Promise<boolean> {
  const text = note.trim()
  if (!text || !(await saveApproval(client, goal, { approval: 'draft', sentBack: text }))) {
    return false
  }
  const outcome = await tellPlanChat(goal, text).catch((): SendBackOutcome => 'not-sent')
  toast.success(sendBackText(outcome))
  return true
}
