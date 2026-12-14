// Forca fork: the seam's one call in the chat pane. It reads what the recap needs from the
// pane's controller, so the upstream file passes only what it already holds.
import type React from 'react'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { StructuredAgentSubagentRoster } from '../../../../shared/agent-session/view/structured-agent-session-subagent-roster'
import type { NativeChatTurnActivity } from '../../../../shared/native-chat/transcript/turns/native-chat-turn-activity'
import { SessionRecapStrip } from './SessionRecapStrip'

const TITLE_MAX = 80

export type SessionRecapController = {
  messages: readonly NativeChatMessage[]
  subagentRoster: StructuredAgentSubagentRoster
  isWorking: boolean
  turnActivity: NativeChatTurnActivity | null
  hasOlder?: boolean
}

/** The chat's first prompt, cut short: the title of a copied recap. */
function recapTitle(messages: readonly NativeChatMessage[]): string {
  const first = messages.find((m) => m.role === 'user' && !m.agentId)
  const text = first?.blocks
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) {
    return 'Session recap'
  }
  return text.length > TITLE_MAX ? `${text.slice(0, TITLE_MAX - 1)}…` : text
}

/** `asking`: the agent waits on the user (a question, a permission or a form). */
export function ForcaSessionRecapStrip({
  controller,
  pane,
  asking
}: {
  controller: SessionRecapController
  pane: { target: RuntimeClientTarget; sessionId: string; isVisible: boolean }
  asking: boolean
}): React.JSX.Element | null {
  return (
    <SessionRecapStrip
      target={pane.target}
      sessionId={pane.sessionId}
      messages={controller.messages}
      roster={controller.subagentRoster}
      working={controller.isWorking}
      now={controller.turnActivity?.text ?? null}
      partial={controller.hasOlder === true}
      waitingOnUser={asking}
      visible={pane.isVisible}
      title={recapTitle(controller.messages)}
    />
  )
}
