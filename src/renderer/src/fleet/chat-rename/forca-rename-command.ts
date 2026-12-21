// Forca fork: `/rename NAME` in a chat's composer names the chat, like the tab's Rename. Forca
// owns the command for every agent, so the name reaches tabs, the sidebar and Session History,
// and the draft never reaches the agent.
import type { SlashCommandSuggestion } from '../../../../shared/native-chat/input/commands/native-chat-slash-commands'

export const RENAME_COMMAND = 'rename'

/** `/rename …` as typed: null when the draft is not the command, '' when no name follows. */
export function renameCommandName(draft: string): string | null {
  const match = /^\/rename(?:\s+([\s\S]*))?$/i.exec(draft.trim())
  if (!match) {
    return null
  }
  return (match[1] ?? '').trim()
}

/** Puts Forca's `/rename` row in the list, replacing an agent's own `/rename`. */
export function withForcaRenameRow(
  commands: readonly SlashCommandSuggestion[],
  copy: { description: string; argumentHint: string }
): readonly SlashCommandSuggestion[] {
  const row: SlashCommandSuggestion = {
    name: RENAME_COMMAND,
    description: copy.description,
    argumentHint: copy.argumentHint,
    orcaOwned: true
  }
  return [...commands.filter((command) => command.name !== RENAME_COMMAND), row]
}
