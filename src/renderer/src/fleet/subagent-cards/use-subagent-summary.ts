// Forca fork: the Haiku line on each subagent card. One model call at a time per subagent; while it
// runs, a new summary at most every REFRESH_MS; once it ends, one more for its result.
import { useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NativeChatSubagentEntry } from '../../../../shared/native-chat/native-chat-types'
import {
  SUBAGENT_SUMMARY_TITLE_CHARS,
  SUBAGENT_SUMMARY_TOOL_CHARS,
  subagentSummaryMessageTail,
  type SubagentSummary
} from '../../../../shared/fleet/subagent-summary/subagent-summary-prompt'

const REFRESH_MS = 90_000
// After a failed call (no sign-in, CLI missing), wait before any subagent asks again.
const FAILURE_PAUSE_MS = 5 * 60_000

type Slot = { key: string; text: string | null; at: number; busy: boolean }

const slots = new Map<string, Slot>()
const listeners = new Set<() => void>()
let pausedUntil = 0

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribeSlots(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** What a summary is about: a new message or a new state asks for a new summary. */
export function subagentSummaryKey(entry: NativeChatSubagentEntry): string {
  const message = entry.lastMessage?.trim() ?? ''
  return `${entry.state}:${message.length}:${message.slice(-160)}`
}

/** "Bash: pnpm test", cut to fit. */
export function subagentToolLine(entry: NativeChatSubagentEntry): string | undefined {
  const operation = entry.operation
  if (!operation) {
    return undefined
  }
  const line = operation.input ? `${operation.toolName}: ${operation.input}` : operation.toolName
  return line.replace(/\s+/g, ' ').slice(0, SUBAGENT_SUMMARY_TOOL_CHARS)
}

/** For fixtures: a summary as if Haiku had written it. */
export function seedSubagentSummary(entry: NativeChatSubagentEntry, text: string): void {
  slots.set(entry.id, { key: subagentSummaryKey(entry), text, at: Date.now(), busy: false })
}

async function requestSummary(
  target: RuntimeClientTarget,
  entry: NativeChatSubagentEntry,
  key: string
): Promise<void> {
  const previous = slots.get(entry.id)
  slots.set(entry.id, { key, text: previous?.text ?? null, at: Date.now(), busy: true })
  notify()
  let text = previous?.text ?? null
  try {
    const tool = entry.state === 'working' ? subagentToolLine(entry) : undefined
    const result = await callRuntimeRpc<SubagentSummary | null>(
      target,
      'fleetSubagentSummary.summarize',
      {
        agentId: entry.id,
        title: entry.label.slice(0, SUBAGENT_SUMMARY_TITLE_CHARS),
        state: entry.state,
        ...(tool ? { tool } : {}),
        message: subagentSummaryMessageTail(entry.lastMessage ?? '')
      },
      { timeoutMs: 90_000 }
    )
    text = result?.text ?? text
  } catch {
    pausedUntil = Date.now() + FAILURE_PAUSE_MS
  }
  slots.set(entry.id, { key, text, at: Date.now(), busy: false })
  notify()
}

export function useSubagentSummary(
  target: RuntimeClientTarget,
  entry: NativeChatSubagentEntry
): { text: string | null; busy: boolean } {
  // Each change replaces the slot object, so the snapshot is stable until this subagent's changes.
  const slot = useSyncExternalStore(subscribeSlots, () => slots.get(entry.id))
  // Asks with the target and entry of the moment the timer fires.
  const request = useEffectEvent(() => {
    void requestSummary(target, entry, subagentSummaryKey(entry))
  })
  const key = subagentSummaryKey(entry)
  const hasMessage = Boolean(entry.lastMessage?.trim())
  const busy = slot?.busy ?? false
  const at = slot?.at ?? 0
  const stale = slot?.key !== key
  useEffect(() => {
    if (!hasMessage || busy || !stale) {
      return
    }
    // A running subagent talks often: keep its last line a while. Its result is asked for at once.
    const wait = Math.max(
      pausedUntil - Date.now(),
      entry.state === 'working' && at ? at + REFRESH_MS - Date.now() : 0,
      0
    )
    const timer = setTimeout(() => {
      if (Date.now() >= pausedUntil) {
        request()
      }
    }, wait)
    return () => clearTimeout(timer)
  }, [hasMessage, busy, stale, at, key, entry.state])
  return { text: slot?.text ?? null, busy }
}
