// Forca fork: finds the buttons for a chat's last reply once its turn has ended.
import { useEffect, useEffectEvent, useMemo } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  nextStepsAskTail,
  nextStepsReplyTail,
  replyMayOfferNextSteps,
  type NextStepsResult
} from '../../../../shared/fleet/next-steps/next-steps-prompt'
import { nextStepsEntry, setNextStepsEntry, useNextStepsEntry } from './next-steps-store'

// After a failed call (no sign-in, CLI missing), wait before any chat asks again.
const FAILURE_PAUSE_MS = 5 * 60_000
let pausedUntil = 0

function messageText(message: NativeChatMessage): string {
  return message.blocks
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n')
    .trim()
}

/** The reply that ends the chat and what the person asked before it, or null if the person spoke last. */
export function lastReplyOf(
  messages: readonly NativeChatMessage[]
): { id: string; reply: string; ask: string } | null {
  let found: { id: string; reply: string } | null = null
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message?.role === 'user') {
      return found ? { ...found, ask: messageText(message) } : null
    }
    if (message?.role === 'assistant' && !found) {
      const reply = messageText(message)
      found = reply ? { id: message.id, reply } : null
    }
  }
  return found ? { ...found, ask: '' } : null
}

async function requestNextSteps(
  target: RuntimeClientTarget,
  sessionId: string,
  last: { id: string; reply: string; ask: string }
): Promise<void> {
  setNextStepsEntry(last.id, { phase: 'busy' })
  try {
    const ask = last.ask ? nextStepsAskTail(last.ask) : ''
    const result = await callRuntimeRpc<NextStepsResult>(
      target,
      'fleetNextSteps.suggest',
      { sessionId, reply: nextStepsReplyTail(last.reply), ...(ask ? { ask } : {}) },
      { timeoutMs: 90_000 }
    )
    setNextStepsEntry(last.id, { phase: 'ready', actions: result?.actions ?? [] })
  } catch {
    pausedUntil = Date.now() + FAILURE_PAUSE_MS
    setNextStepsEntry(last.id, { phase: 'ready', actions: [] })
  }
}

export function useNextSteps(args: {
  sessionId: string | null
  target: RuntimeClientTarget | undefined
  messages: readonly NativeChatMessage[]
  working: boolean
}) {
  const { sessionId, target, messages, working } = args
  const last = useMemo(() => (working ? null : lastReplyOf(messages)), [messages, working])
  const entry = useNextStepsEntry(last?.id ?? null)
  // The reply when the effect runs; reading it does not re-run the effect.
  const currentReply = useEffectEvent(() => last)
  const lastId = last?.id
  // Keyed on the reply's id: its text is final once the turn has ended.
  useEffect(() => {
    const reply = currentReply()
    if (!reply || !sessionId || !target || nextStepsEntry(reply.id) || Date.now() < pausedUntil) {
      return
    }
    if (!replyMayOfferNextSteps(reply.reply)) {
      setNextStepsEntry(reply.id, { phase: 'ready', actions: [] })
      return
    }
    void requestNextSteps(target, sessionId, reply)
  }, [lastId, sessionId, target])
  return { messageId: lastId ?? null, entry }
}
