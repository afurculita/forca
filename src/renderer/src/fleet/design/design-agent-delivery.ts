// Hands a design run to the workspace's own agent: the running one if there is one, else a new tab.
import { useAppStore } from '@/store'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import {
  deriveRunningAgentSendTargets,
  runningAgentMessageTarget
} from '@/lib/agent-session/messaging/running-agent-targets'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { resolveDefaultAgentForWorktreeNewTab } from '@/lib/agent-session/launch/shortcuts/agent-tab-shortcuts'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'

export type DesignDeliveryOutcome =
  | { status: 'sent-to-running'; title: string }
  | { status: 'launched' }
  | { status: 'no-agent' }
  | { status: 'failed'; reason: string }

export async function deliverDesignMessage(
  worktreeId: string,
  message: string
): Promise<DesignDeliveryOutcome> {
  const targets = deriveRunningAgentSendTargets(useAppStore.getState(), worktreeId)
  const running = targets[0]
  if (running) {
    const result = await sendMessageToAgent({
      worktreeId,
      target: runningAgentMessageTarget(running),
      prompt: message
    })
    if (result.status === 'sent' || result.status === 'unconfirmed') {
      const title =
        running.kind === 'terminal'
          ? (running.entry.terminalTitle ?? running.entry.agentType)
          : running.title
      return { status: 'sent-to-running', title: title || 'agent' }
    }
    // A busy or unready agent: fall through and start a fresh one rather than lose the run.
  }
  const agent = await resolveDefaultAgentForWorktreeNewTab(useAppStore.getState, worktreeId)
  if (!agent) {
    return { status: 'no-agent' }
  }
  launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent,
    worktreeId,
    prompt: message,
    promptDelivery: 'submit-after-ready'
  })
  return { status: 'launched' }
}
