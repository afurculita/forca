// Forca fork: `/task TITLE` in a chat's composer makes a follow-up of the chat's task (or a plain
// task), linked to the chat; the draft never reaches the agent (fleet/plans/tasks-redesign.md).
import type { SlashCommandSuggestion } from '../../../../../shared/native-chat/input/commands/native-chat-slash-commands'
import { translate } from '@/i18n/i18n'

export const TASK_COMMAND = 'task'

/** `/task …` as typed: null when the draft is not the command, '' when no title follows. */
export function taskCommandTitle(draft: string): string | null {
  const match = /^\/task(?:\s+([\s\S]*))?$/i.exec(draft.trim())
  return match ? (match[1] ?? '').trim() : null
}

/** Puts Forca's `/task` row in the list, replacing an agent's own `/task`. */
export function withForcaTaskRow(
  commands: readonly SlashCommandSuggestion[]
): readonly SlashCommandSuggestion[] {
  const row: SlashCommandSuggestion = {
    name: TASK_COMMAND,
    description: translate('fleet.chatTask.command', "Make a follow-up of this chat's task"),
    argumentHint: translate('fleet.chatTask.commandHint', '<title>'),
    orcaOwned: true
  }
  return [...commands.filter((command) => command.name !== TASK_COMMAND), row]
}
