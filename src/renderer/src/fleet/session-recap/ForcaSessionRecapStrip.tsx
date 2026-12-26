// Forca fork: the seam's one call in the chat pane, with the paused bar under the recap. It reads what the recap needs from the
// pane's controller, so the upstream file passes only what it already holds.
import type React from 'react'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { StructuredAgentSubagentRoster } from '../../../../shared/agent-session/view/structured-agent-session-subagent-roster'
import type { NativeChatTurnActivity } from '../../../../shared/native-chat/transcript/turns/native-chat-turn-activity'
import { SessionRecapStrip } from './SessionRecapStrip'
import { ForcaSessionPauseBar } from '../session-pause/ForcaSessionPauseBar'
import type { SessionRecapSideChat } from './use-ask-agent-recap'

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

/** `prompt`: what the agent waits on the user for (a question, a permission or a form), or null. */
export function ForcaSessionRecapStrip({
  controller,
  pane,
  prompt,
  transport
}: {
  controller: SessionRecapController
  pane: { target: RuntimeClientTarget; sessionId: string; isVisible: boolean; agent: string }
  prompt: unknown
  /** The composer's side chat (`/btw`), for "Ask the agent". */
  transport: { sideChat?: SessionRecapSideChat }
}): React.JSX.Element | null {
  return (
    <>
      <SessionRecapStrip
        target={pane.target}
        sessionId={pane.sessionId}
        messages={controller.messages}
        roster={controller.subagentRoster}
        working={controller.isWorking}
        now={controller.turnActivity?.text ?? null}
        partial={controller.hasOlder === true}
        waitingOnUser={prompt !== null && prompt !== undefined}
        visible={pane.isVisible}
        title={recapTitle(controller.messages)}
        agent={pane.agent}
        sideChat={transport.sideChat}
      />
      <ForcaSessionPauseBar />
    </>
  )
}
