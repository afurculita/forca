// Forca fork (fleet/plans/command-box.md, FOR-468): `/model` in the command box. `/model` lists
// the agent's models as rows; `/model fab` narrows them; picking one sets the model for the next
// send, like the agent chip, and empties the box for the task. The chat input's own "/" menu
// offers `/model` too, so the command can be found by typing "/".
import { translate } from '@/i18n/i18n'
import type { SlashCommandSuggestion } from '../../../../shared/native-chat/input/commands/native-chat-slash-commands'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import {
  commandBoxModelChoices,
  commandBoxModelFor,
  type CommandBoxModelChoice,
  type CommandBoxModelPick
} from './command-box-model-pick'

export const MODEL_COMMAND = 'model'
const MODEL_QUERY = /^model(?:\s+(.*))?$/i

const commandBoxSessions = new Set<string>()

/** The command box notes its input's session when it makes it, before the input reads its menu. */
export function noteCommandBoxSession(sessionId: string): void {
  commandBoxSessions.add(sessionId)
}

/** Whether a chat input is the command box's. */
export function isCommandBoxSession(transport: { sessionId: string } | undefined): boolean {
  return transport !== undefined && commandBoxSessions.has(transport.sessionId)
}

/** Adds `/model` to the command box's "/" menu, unless the list already has one. */
export function withForcaModelRow(
  commands: readonly SlashCommandSuggestion[],
  commandBox: boolean
): readonly SlashCommandSuggestion[] {
  if (!commandBox || commands.some((command) => command.name === MODEL_COMMAND)) {
    return commands
  }
  const row: SlashCommandSuggestion = {
    name: MODEL_COMMAND,
    description: translate('fleet.commandBox.modelCommand', 'Pick the model for this task'),
    orcaOwned: true
  }
  return [row, ...commands]
}

/** The model name typed after `/model` ('' for none), or null when the text is not `/model`. */
export function modelCommandQuery(commandQuery: string): string | null {
  const match = MODEL_QUERY.exec(commandQuery.trim())
  return match ? (match[1] ?? '').trim() : null
}

export type CommandBoxModelRow = {
  agent: TuiAgent
  agentLabel: string
  model: CommandBoxModelChoice
  current: boolean
}

/** The rows `/model` lists: the agent's models matching the typed name, the current one marked. */
export function commandBoxModelRows(
  entry: AgentPickerEntry | undefined,
  name: string,
  pick: CommandBoxModelPick | null
): CommandBoxModelRow[] {
  if (!entry) {
    return []
  }
  const current = commandBoxModelFor(entry, pick)?.id
  const typed = name.toLowerCase()
  return commandBoxModelChoices(entry)
    .filter(
      (model) =>
        !typed ||
        model.label.toLowerCase().includes(typed) ||
        model.id.toLowerCase().includes(typed)
    )
    .map((model) => ({
      agent: entry.agent,
      agentLabel: entry.label,
      model,
      current: model.id === current
    }))
}
