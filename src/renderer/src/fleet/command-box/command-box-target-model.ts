// Forca fork (fleet/plans/command-box.md, step 4): where a message from the command box goes, and
// the room context it carries. Pure, so the rules are tested without the stores.
import type { ChatKey } from '../chat-rooms/tab-owner-model'

/** An open chat in the workspace, as `@` lists it and "Send to" names it. */
export type CommandBoxChat = {
  /** `session:<id>` for a native chat, `tab:<id>` for an agent in a terminal. */
  chat: ChatKey
  /** The strip tab that shows it. */
  tabId: string
  name: string
}

/** Where "Ask in this room" goes: the room's own chat, or a new chat for the view on screen. */
export type CommandBoxRoomTarget =
  | { kind: 'chat'; chat: ChatKey; tabId: string; name: string }
  | { kind: 'view'; tabId: string; name: string }

/** The terminal whose last output a message carries. */
export type CommandBoxTerminalContext = { tabId: string; name: string }

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** `@Name` standing on its own: at the start or after a space, and followed by an end or a space. */
const mentionPattern = (name: string): RegExp =>
  new RegExp(`(^|\\s)@${escapeRegExp(name)}(?=$|[\\s,.:;!?])`, 'i')

/**
 * The chats `@`-mentioned in the text, in the order they appear. Longer names are matched first,
 * so "Fix login" wins over "Fix".
 */
export function mentionedChats(text: string, chats: readonly CommandBoxChat[]): CommandBoxChat[] {
  const found: { chat: CommandBoxChat; at: number }[] = []
  let rest = text
  for (const chat of [...chats].sort((left, right) => right.name.length - left.name.length)) {
    const match = chat.name.trim() ? mentionPattern(chat.name).exec(rest) : null
    if (match) {
      found.push({ chat, at: match.index })
      // Blank it out at the same length, so later matches keep their places.
      rest = rest.replace(mentionPattern(chat.name), (whole) => ' '.repeat(whole.length))
    }
  }
  return found.sort((left, right) => left.at - right.at).map((entry) => entry.chat)
}

/** The message without the `@Name` that only said where it goes. */
export function stripChatMention(text: string, name: string): string {
  return text
    .replace(mentionPattern(name), '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]+/gm, '')
    .trim()
}

/** The last `count` lines of a terminal's text, without blank lines at its end. */
export function lastLines(text: string, count: number): string {
  const lines = text.replace(/\s+$/, '').split('\n')
  return lines.slice(-count).join('\n')
}

/** The message with the terminal's last output under it, fenced so the agent reads it as output. */
export function withTerminalOutput(prompt: string, name: string, output: string): string {
  if (!output.trim()) {
    return prompt
  }
  const fence = output.includes('```') ? '````' : '```'
  return `${prompt}\n\nLast output of the terminal "${name}":\n${fence}text\n${output}\n${fence}`
}
