// Forca fork (fleet/plans/command-box.md, step 3): the chat input in the Start box. The input owns
// the text; this store tells the list what it holds, and hands a picked "Ask" row the input's
// finished message (pills, skills and pasted files resolved) to launch with.
import { create } from 'zustand'
import type { NativeChatComposerHandle } from '@/store/native-chat/mounted-composers/native-chat-composer-handle'

type CommandBoxComposerState = {
  /** The chat input is on screen in the Start box, in place of the plain search field. */
  active: boolean
  /** Its text as typed, line breaks kept. */
  text: string
  /** Pills and images in it: any of them makes the text a message. */
  pills: number
}

export const useCommandBoxComposer = create<CommandBoxComposerState>(() => ({
  active: false,
  text: '',
  pills: 0
}))

export function setCommandBoxComposerDraft(text: string, pills: number): void {
  const state = useCommandBoxComposer.getState()
  if (state.text !== text || state.pills !== pills) {
    useCommandBoxComposer.setState({ text, pills })
  }
}

export function setCommandBoxComposerActive(active: boolean): void {
  if (useCommandBoxComposer.getState().active !== active) {
    useCommandBoxComposer.setState(active ? { active } : { active, text: '', pills: 0 })
  }
}

export type CommandBoxLaunch = (prompt: string) => boolean | void | Promise<boolean>

let composer: NativeChatComposerHandle | null = null
let clearText: (() => void) | null = null

/** The box's own "empty the input" (Esc with text), for rows that leave the box open. */
export function registerCommandBoxClear(clear: (() => void) | null): void {
  clearText = clear
}

export function clearCommandBoxText(): void {
  clearText?.()
}
let pendingLaunch: CommandBoxLaunch | null = null

export function attachCommandBoxComposer(handle: NativeChatComposerHandle | null): void {
  composer = handle
}

/**
 * Puts the cursor back in the box's chat input; false when it is not on screen. Focusing its
 * editable element brings back the input's own caret and selection (after ⌘A, the selection), so
 * a list field that took the focus for a moment changes nothing. Only an input not drawn yet is
 * asked to focus, with the caret at the end.
 */
export function focusCommandBoxComposer(): boolean {
  const editable = document.querySelector<HTMLElement>(
    '[data-testid="command-box-composer"] [contenteditable="true"]'
  )
  if (editable) {
    if (!editable.contains(document.activeElement)) {
      editable.focus()
    }
    return true
  }
  return composer?.focus({ caretAtEnd: true }) ?? false
}

/**
 * Sends the input's message through `launch`: the input resolves its pills, skills and pasted
 * files first, then hands the text to `takeCommandBoxLaunch`. False with no input to send from.
 */
export function sendCommandBoxMessage(launch: CommandBoxLaunch): boolean {
  if (!composer?.submit) {
    return false
  }
  pendingLaunch = launch
  composer.submit()
  return true
}

/** The launch a picked row asked for; reading it clears it. */
export function takeCommandBoxLaunch(): CommandBoxLaunch | null {
  const launch = pendingLaunch
  pendingLaunch = null
  return launch
}

type JsonNode = { type?: string; content?: readonly JsonNode[] }

const PLAIN_NODES = new Set(['doc', 'paragraph', 'text', 'hardBreak'])

/** Pills in the input's document: every node that is not plain text, a paragraph or a line break. */
export function countComposerPills(document: JsonNode | undefined): number {
  if (!document) {
    return 0
  }
  const own = document.type && !PLAIN_NODES.has(document.type) ? 1 : 0
  return own + (document.content ?? []).reduce((sum, node) => sum + countComposerPills(node), 0)
}

/** The text the list searches: one line, as the plain search field holds it. */
export function flatComposerText(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ')
}
