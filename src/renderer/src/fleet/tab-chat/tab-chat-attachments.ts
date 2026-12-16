// Forca fork: what a tab chat question carries, shown as attachments on the message
// (fleet/plans/tab-chat.md). The tab rides on the first question, and again only when it changes.
import type { TabChatContext, TabChatTurn } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { contextChipLabel } from './tab-context-build'

export type TabChatAttachment = { kind: 'tab' | 'selection'; label: string }

/** A turn in the floating chat: a user turn keeps the attachments it was sent with. */
export type TabChatThreadTurn = TabChatTurn & { attached?: TabChatAttachment[] }

type AttachState = {
  turns: readonly TabChatThreadTurn[]
  context: TabChatContext | null
  contextOff: boolean
  selectionOff: boolean
}

/** The index of the user turn holding the latest tab attachment, or -1. */
export function lastTabAttachmentAt(turns: readonly TabChatThreadTurn[]): number {
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    if (turns[index].attached?.some((item) => item.kind === 'tab')) {
      return index
    }
  }
  return -1
}

/** Whether the next question carries the tab as a new attachment: none sent yet, or it changed. */
export function tabAttachmentPending(state: AttachState): boolean {
  const at = lastTabAttachmentAt(state.turns)
  if (at === -1) {
    return true
  }
  if (!state.context) {
    return false
  }
  const sent = state.turns[at].attached?.find((item) => item.kind === 'tab')
  return sent?.label !== contextChipLabel(state.context)
}

/** The attachments the next question is sent with. */
export function nextAttachments(state: AttachState, selectionLabel: string): TabChatAttachment[] {
  if (state.contextOff || !state.context) {
    return []
  }
  const attached: TabChatAttachment[] = []
  if (tabAttachmentPending(state)) {
    attached.push({ kind: 'tab', label: contextChipLabel(state.context) })
  }
  if (!state.selectionOff && state.context.selection) {
    attached.push({ kind: 'selection', label: selectionLabel })
  }
  return attached
}
