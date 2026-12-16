// Forca fork: next-step buttons under a chat's last reply. Holds each chat's send (registered by
// its session controller) and the buttons found for each reply, so a remount never asks again.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import type { AgentJournalMessageItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NextStepAction } from '../../../../shared/fleet/next-steps/next-steps-prompt'

export type NextStepsSend = (
  text: string,
  attachments: readonly never[],
  request?: { skills?: NonNullable<AgentJournalMessageItem['skills']> }
) => boolean | 'queued' | Promise<boolean>

export type NextStepsChat = { send: NextStepsSend; target: RuntimeClientTarget }

/** A reply's buttons: being found, found (maybe none), or used up by a click or a dismiss. */
export type NextStepsEntry =
  | { phase: 'busy' }
  | { phase: 'ready'; actions: readonly NextStepAction[] }
  | { phase: 'done' }

const chats = new Map<string, NextStepsChat>()
const entries = new Map<string, NextStepsEntry>()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Lets this chat's transcript send a clicked button the way a typed message goes. */
export function useNextStepsSender(
  scope: string | undefined,
  send: NextStepsSend,
  target: RuntimeClientTarget
): void {
  const sendRef = useRef(send)
  useLayoutEffect(() => {
    sendRef.current = send
  }, [send])
  useEffect(() => {
    if (!scope) {
      return
    }
    const chat: NextStepsChat = { send: (...input) => sendRef.current(...input), target }
    chats.set(scope, chat)
    emit()
    return () => {
      if (chats.get(scope) === chat) {
        chats.delete(scope)
        emit()
      }
    }
  }, [scope, target])
}

export function useNextStepsChat(scope: string | null): NextStepsChat | undefined {
  return useSyncExternalStore(subscribe, () => (scope ? chats.get(scope) : undefined))
}

export function useNextStepsEntry(messageId: string | null): NextStepsEntry | undefined {
  return useSyncExternalStore(subscribe, () => (messageId ? entries.get(messageId) : undefined))
}

export function nextStepsEntry(messageId: string): NextStepsEntry | undefined {
  return entries.get(messageId)
}

export function setNextStepsEntry(messageId: string, entry: NextStepsEntry): void {
  entries.set(messageId, entry)
  emit()
}

/** Test seam: forget every chat and reply. */
export function resetNextStepsForTests(): void {
  chats.clear()
  entries.clear()
  emit()
}
