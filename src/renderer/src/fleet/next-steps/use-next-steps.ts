// Forca fork: finds the buttons for a chat's last reply once its turn has ended, and picks which
// buttons to show: this reply's unused ones, or, when it offers none, an earlier reply's unused ones.
import { useEffect, useEffectEvent, useMemo } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  listedNextSteps,
  nextStepsAskTail,
  nextStepsReplyTail,
  readNextStepActions,
  replyMayOfferNextSteps,
  type NextStepAction
} from '../../../../shared/fleet/next-steps/next-steps-prompt'
import {
  nextStepsEntry,
  nextStepsKey,
  setNextStepsEntry,
  useNextStepsEntry,
  useNextStepsSelect,
  type NextStepsEntry
} from './next-steps-store'

// After a failed call (no sign-in, CLI missing), wait before any chat asks again.
const FAILURE_PAUSE_MS = 5 * 60_000
// How many earlier turns are searched for unused buttons.
const EARLIER_TURNS = 3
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

/** The replies that ended the turns before the last one, newest first. */
export function earlierReplies(messages: readonly NativeChatMessage[], limit: number): string[] {
  const replies: string[] = []
  let index = messages.length - 1
  // Skip the last turn: everything after the person's last message.
  while (index >= 0 && messages[index]?.role !== 'user') {
    index--
  }
  let found: string | null = null
  for (index--; index >= 0 && replies.length < limit; index--) {
    const message = messages[index]
    if (message?.role === 'user') {
      if (found) {
        replies.push(found)
      }
      found = null
    } else if (message?.role === 'assistant' && !found) {
      found = messageText(message) || null
    }
  }
  if (found && replies.length < limit) {
    replies.push(found)
  }
  return replies
}

export function unusedActions(entry: NextStepsEntry | undefined): readonly NextStepAction[] {
  if (entry?.phase !== 'ready') {
    return []
  }
  const used = new Set(entry.used ?? [])
  return entry.actions.filter((action) => !used.has(action.text))
}

/**
 * Which reply's buttons to show: the last reply's, while any are unused. When the last reply offers
 * none, the nearest earlier reply that offered some, if any of those are unused and not dismissed.
 */
export function shownNextStepsKey(
  currentKey: string,
  earlierKeys: readonly string[],
  entryOf: (key: string) => NextStepsEntry | undefined
): string | null {
  const current = entryOf(currentKey)
  if (current?.phase !== 'ready') {
    return null
  }
  if (current.actions.length > 0) {
    return unusedActions(current).length > 0 ? currentKey : null
  }
  for (const key of earlierKeys) {
    const entry = entryOf(key)
    if (entry?.phase === 'done') {
      return null
    }
    if (entry?.phase === 'ready' && entry.actions.length > 0) {
      return unusedActions(entry).length > 0 ? key : null
    }
  }
  return null
}

async function requestNextSteps(
  target: RuntimeClientTarget,
  sessionId: string,
  key: string,
  last: { reply: string; ask: string }
): Promise<void> {
  setNextStepsEntry(key, { phase: 'busy' })
  try {
    const ask = last.ask ? nextStepsAskTail(last.ask) : ''
    const result = await callRuntimeRpc<{ actions?: unknown } | null>(
      target,
      'fleetNextSteps.suggest',
      { sessionId, reply: nextStepsReplyTail(last.reply), ...(ask ? { ask } : {}) },
      { timeoutMs: 90_000 }
    )
    setNextStepsEntry(key, { phase: 'ready', actions: readNextStepActions(result?.actions) })
  } catch {
    pausedUntil = Date.now() + FAILURE_PAUSE_MS
    // Not kept: after a restart this reply is asked about again.
    setNextStepsEntry(key, { phase: 'ready', actions: [] }, { keep: false })
  }
}

export function useNextSteps(args: {
  sessionId: string | null
  target: RuntimeClientTarget | undefined
  messages: readonly NativeChatMessage[]
  working: boolean
}): { key: string | null; actions: readonly NextStepAction[] } {
  const { sessionId, target, messages, working } = args
  const last = useMemo(() => (working ? null : lastReplyOf(messages)), [messages, working])
  const currentKey = sessionId && last ? nextStepsKey(sessionId, last.reply) : null
  const earlierKeys = useMemo(
    () =>
      sessionId && !working
        ? earlierReplies(messages, EARLIER_TURNS).map((reply) => nextStepsKey(sessionId, reply))
        : [],
    [messages, sessionId, working]
  )
  const shownKey = useNextStepsSelect(() =>
    currentKey ? shownNextStepsKey(currentKey, earlierKeys, nextStepsEntry) : null
  )
  const shown = useNextStepsEntry(shownKey)
  // The reply when the effect runs; reading it does not re-run the effect.
  const currentReply = useEffectEvent(() => last)
  // Keyed on the reply's text: it is final once the turn has ended.
  useEffect(() => {
    const reply = currentReply()
    if (!reply || !currentKey || !sessionId || !target || nextStepsEntry(currentKey)) {
      return
    }
    const listed = listedNextSteps(reply.reply)
    if (listed) {
      setNextStepsEntry(currentKey, { phase: 'ready', actions: listed })
      return
    }
    if (!replyMayOfferNextSteps(reply.reply)) {
      // Not kept: the check is free to run again.
      setNextStepsEntry(currentKey, { phase: 'ready', actions: [] }, { keep: false })
      return
    }
    if (Date.now() < pausedUntil) {
      return
    }
    void requestNextSteps(target, sessionId, currentKey, reply)
  }, [currentKey, sessionId, target])
  return { key: shownKey, actions: unusedActions(shown) }
}
