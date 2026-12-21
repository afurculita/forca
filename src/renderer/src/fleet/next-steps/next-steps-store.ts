// Forca fork: next-step buttons under a chat's last reply. Holds each chat's send (registered by
// its session controller) and the buttons found for each reply. Found buttons, and which of them
// were used, are kept in localStorage, so a remount or an app restart never asks the model again.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import type { AgentJournalMessageItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  nextStepsReplyTail,
  readNextStepActions,
  type NextStepAction
} from '../../../../shared/fleet/next-steps/next-steps-prompt'
import { hashText } from '../reading/reading-plan-cache'

export type NextStepsSend = (
  text: string,
  attachments: readonly never[],
  request?: { skills?: NonNullable<AgentJournalMessageItem['skills']> }
) => boolean | 'queued' | Promise<boolean>

export type NextStepsChat = { send: NextStepsSend; target: RuntimeClientTarget }

/**
 * A reply's buttons: being found, found (maybe none; `used` holds the texts already sent), or
 * dismissed.
 */
export type NextStepsEntry =
  | { phase: 'busy' }
  | { phase: 'ready'; actions: readonly NextStepAction[]; used?: readonly string[] }
  | { phase: 'done' }

export const NEXT_STEPS_CACHE_SIZE = 300
// Bump the version when the prompt's answer changes shape: older buttons are then not reused.
const STORAGE_KEY = 'forca.nextSteps.v2'

const chats = new Map<string, NextStepsChat>()
/** Oldest first. Null until read from storage. */
let entries: Map<string, NextStepsEntry> | null = null
/** Entries kept only until the app quits: a failed call, or a reply the cue check skipped. */
const notKept = new Set<string>()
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

/** The key of a chat's reply: the same reply text in the same chat gives the same buttons. */
export function nextStepsKey(sessionId: string, reply: string): string {
  return `${sessionId}#${hashText(nextStepsReplyTail(reply))}`
}

function readEntry(value: unknown): NextStepsEntry | null {
  if (!value || typeof value !== 'object' || !('phase' in value)) {
    return null
  }
  if (value.phase === 'done') {
    return { phase: 'done' }
  }
  if (value.phase !== 'ready') {
    return null
  }
  const stored = 'used' in value ? value.used : undefined
  const used = Array.isArray(stored)
    ? stored.filter((text): text is string => typeof text === 'string')
    : []
  return {
    phase: 'ready',
    actions: readNextStepActions(
      'actions' in value ? value.actions : undefined,
      Number.MAX_SAFE_INTEGER
    ),
    ...(used.length > 0 ? { used } : {})
  }
}

function readStored(): Map<string, NextStepsEntry> {
  const map = new Map<string, NextStepsEntry>()
  try {
    const raw: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '[]')
    for (const item of Array.isArray(raw) ? raw : []) {
      const pair: unknown[] = Array.isArray(item) ? item : []
      const [key, value] = pair
      const entry = readEntry(value)
      if (typeof key === 'string' && entry) {
        map.set(key, entry)
      }
    }
  } catch {
    // A broken store is an empty one.
  }
  return map
}

function store(): Map<string, NextStepsEntry> {
  entries ??= readStored()
  return entries
}

function persist(map: Map<string, NextStepsEntry>): void {
  const kept = [...map.entries()].filter(
    ([key, entry]) => entry.phase !== 'busy' && !notKept.has(key)
  )
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(kept))
  } catch {
    // Storage full or off: the buttons stay in memory until the app quits.
  }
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

export function useNextStepsEntry(key: string | null): NextStepsEntry | undefined {
  return useSyncExternalStore(subscribe, () => (key ? store().get(key) : undefined))
}

/** A value worked out from the store, read again whenever the store changes. Must be a primitive. */
export function useNextStepsSelect<T extends string | number | boolean | null>(select: () => T): T {
  return useSyncExternalStore(subscribe, select)
}

export function nextStepsEntry(key: string): NextStepsEntry | undefined {
  return store().get(key)
}

/** Sets a reply's buttons. `keep: false` holds them only until the app quits. */
export function setNextStepsEntry(
  key: string,
  entry: NextStepsEntry,
  options: { keep?: boolean } = {}
): void {
  const map = store()
  map.delete(key)
  map.set(key, entry)
  if (options.keep === false) {
    notKept.add(key)
  } else {
    notKept.delete(key)
  }
  while (map.size > NEXT_STEPS_CACHE_SIZE) {
    const oldest = map.keys().next().value
    if (oldest === undefined) {
      break
    }
    map.delete(oldest)
    notKept.delete(oldest)
  }
  if (entry.phase !== 'busy') {
    persist(map)
  }
  emit()
}

/** Marks button texts as sent, so they are not offered again. */
export function markNextStepsUsed(key: string, texts: readonly string[]): void {
  const entry = store().get(key)
  if (entry?.phase !== 'ready') {
    return
  }
  setNextStepsEntry(key, { ...entry, used: [...new Set([...(entry.used ?? []), ...texts])] })
}

/** Test seam: forget every chat and reply. With `memoryOnly`, the next read comes from storage. */
export function resetNextStepsForTests(options: { memoryOnly?: boolean } = {}): void {
  chats.clear()
  entries = null
  notKept.clear()
  if (!options.memoryOnly) {
    globalThis.localStorage?.removeItem(STORAGE_KEY)
  }
  emit()
}
