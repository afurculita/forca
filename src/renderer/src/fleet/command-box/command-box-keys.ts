// Forca fork (fleet/plans/command-box.md, "Keys"): what Enter and Tab do on the selected row.
// Pure, so the rules live in one table the list and the tests share.
import type { CommandBoxQuery } from './command-box-query'
import type { CommandBoxOwnRow, CommandBoxSendTarget, CommandBoxSource } from './command-box-rows'

/** What a row is for, which decides its keys. A row the box makes itself uses its `kind`. */
export type CommandBoxRowRole =
  /** Opens something that exists: a room, page, file, terminal or task. */
  | 'open'
  /** Runs a Forca command. */
  | 'command'
  /** Becomes part of the text: a mention, an agent command or a skill. */
  | 'insert'
  | CommandBoxOwnRow['kind']

/** Where an opened or run thing goes: under the view on screen, a new room, or out of sight. */
export type CommandBoxPlacement = 'here' | 'new-room' | 'background'

export type CommandBoxAction =
  | { do: 'open'; placement: CommandBoxPlacement }
  | { do: 'run'; placement: CommandBoxPlacement }
  | { do: 'command' }
  | { do: 'copy' }
  | { do: 'send'; target: CommandBoxSendTarget }
  | { do: 'start-task' }
  | { do: 'insert' }
  | { do: 'newline' }
  | { do: 'none' }

export type CommandBoxModifiers = { alt?: boolean; shift?: boolean; meta?: boolean }

/** The role of a row found in a source, for the query it was found with. */
export function sourceRowRole(
  source: CommandBoxSource,
  mode: CommandBoxQuery['mode']
): CommandBoxRowRole {
  if (mode === 'mention' || source === 'agent-commands' || source === 'skills') {
    return 'insert'
  }
  return source === 'commands' ? 'command' : 'open'
}

/**
 * What Enter does. ⌘⏎ always sends the text as a message, ⌥⏎ means a new room, and ⇧⏎ opens in
 * the background on a row that opens something but adds a new line while writing a message.
 * `hasText` is false when the box holds no words and no pills, so ⌘⏎ has nothing to send.
 */
export function enterAction(
  role: CommandBoxRowRole | null,
  modifiers: CommandBoxModifiers,
  options: { hasText: boolean; sendTarget?: CommandBoxSendTarget; calcReady?: boolean }
): CommandBoxAction {
  if (modifiers.meta) {
    return options.hasText ? { do: 'send', target: 'new-room' } : { do: 'none' }
  }
  switch (role) {
    case 'open':
    case 'web':
      return {
        do: 'open',
        placement: modifiers.shift ? 'background' : modifiers.alt ? 'new-room' : 'here'
      }
    case 'run':
      return {
        do: 'run',
        placement: modifiers.shift ? 'background' : modifiers.alt ? 'new-room' : 'here'
      }
    case 'send':
      if (modifiers.shift) {
        return { do: 'newline' }
      }
      return { do: 'send', target: modifiers.alt ? 'new-room' : (options.sendTarget ?? 'new-room') }
    case 'command':
      return { do: 'command' }
    case 'insert':
      return { do: 'insert' }
    case 'calc':
      return options.calcReady ? { do: 'copy' } : { do: 'none' }
    case 'start-task':
      return { do: 'start-task' }
    case 'hint':
    case null:
      // Why: with no row to act on, ⇧⏎ still has to give a new line, or a message could never
      // start with its first line break while the list is empty.
      return modifiers.shift && options.hasText ? { do: 'newline' } : { do: 'none' }
  }
}

/** What Tab does on the selected row: it turns a mention, command or skill into a pill. */
export function tabAction(role: CommandBoxRowRole | null): CommandBoxAction {
  return role === 'insert' ? { do: 'insert' } : { do: 'none' }
}
