// Forca fork: edit a sent message and send it again.
//
// The flow rides on upstream's rewind. Edit opens the message as a text box; Send rewinds the chat
// to that message (no dialog, files on disk kept) and, once the rewind lands, sends the edited text.
// A message with images goes back to the composer instead, edited, so the person presses Enter.
import { useSyncExternalStore } from 'react'
import type { AgentJournalMessageItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import { returnMessageToComposer } from '@/components/native-chat/session/structured/delivery/structured-agent-session-message-hand-back'

/** An edit on its way: rewinding, then `ready` to send once the chat accepts sends again. */
export type EditResendEntry = {
  itemId: string
  text: string
  phase: 'rewinding' | 'ready'
  skills?: AgentJournalMessageItem['skills']
}

const editing = new Set<string>()
const pending = new Map<string, EditResendEntry>()
/** Messages a rewind took as an edit, read once by the edit that started it. */
const taken = new Set<string>()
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

/** Whether this message shows as a text box. */
export function useEditingMessage(messageId: string): boolean {
  return useSyncExternalStore(subscribe, () => editing.has(messageId))
}

export function setEditingMessage(messageId: string, on: boolean): void {
  if (editing.has(messageId) === on) {
    return
  }
  if (on) {
    editing.add(messageId)
  } else {
    editing.delete(messageId)
  }
  emit()
}

/** The edit this chat's composer scope is carrying, if any. */
export function useEditResendEntry(scope: string | undefined): EditResendEntry | undefined {
  return useSyncExternalStore(subscribe, () => (scope ? pending.get(scope) : undefined))
}

/**
 * Rewind to `itemId` and carry `text` in its place. True when the rewind took the message: the
 * sender then sends it, or it went to the composer. False when the rewind was refused or failed,
 * so the text box stays open with the person's words.
 */
export async function startEditResend(
  scope: string,
  itemId: string,
  text: string,
  rewind: () => Promise<void>
): Promise<boolean> {
  pending.set(scope, { itemId, text, phase: 'rewinding' })
  emit()
  try {
    await rewind()
  } finally {
    const entry = pending.get(scope)
    if (entry?.itemId === itemId && entry.phase === 'rewinding') {
      pending.delete(scope)
      emit()
    }
  }
  return taken.delete(itemId)
}

/**
 * Called where upstream returns a rewound message to the composer. True when the message was an
 * edit: text-only edits wait for the sender; edits with images go to the composer, edited.
 */
export function takeEditResendReturn(
  scope: string,
  itemId: string,
  message: AgentJournalMessageItem
): boolean {
  const entry = pending.get(scope)
  if (!entry || entry.itemId !== itemId) {
    return false
  }
  taken.add(itemId)
  editing.delete(itemId)
  const images = message.blocks.filter((block) => block.type === 'image-ref')
  if (images.length > 0) {
    pending.delete(scope)
    returnEditToComposer(scope, itemId, entry.text, message.skills, images)
  } else {
    pending.set(scope, {
      ...entry,
      phase: 'ready',
      ...(message.skills ? { skills: message.skills } : {})
    })
  }
  emit()
  return true
}

/** Hand the sender's entry over: it is removed so it sends once. */
export function claimReadyEditResend(scope: string, itemId: string): EditResendEntry | undefined {
  const entry = pending.get(scope)
  if (entry?.itemId !== itemId || entry.phase !== 'ready') {
    return undefined
  }
  pending.delete(scope)
  emit()
  return entry
}

export function returnEditToComposer(
  scope: string,
  itemId: string,
  text: string,
  skills?: AgentJournalMessageItem['skills'],
  images: AgentJournalMessageItem['blocks'] = []
): void {
  returnMessageToComposer(
    scope,
    `edited-${itemId}`,
    [{ type: 'text', text }, ...images],
    undefined,
    undefined,
    skills
  )
}

/** Test seam: forget every edit. */
export function resetEditResendForTests(): void {
  editing.clear()
  pending.clear()
  taken.clear()
  emit()
}
