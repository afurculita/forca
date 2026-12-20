// Forca fork (fleet/plans/command-box.md, FOR-467): the model the command box's next send uses.
// The agent chip shows it ("Claude · Opus") and picks another for this task only; the "Ask" rows
// launch with it. The pick ends when the box closes, so the saved default stays as it is.
import { create } from 'zustand'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { agentPickerModels } from '../../../../shared/agent-launch/picker/agent-launch-picker-catalog'

export type CommandBoxModelPick = { agent: TuiAgent; model: string }
export type CommandBoxModelChoice = { id: string; label: string }

type CommandBoxModelState = {
  pick: CommandBoxModelPick | null
  /** The agents' launch entries the list was last built from, for the chip's model menu. */
  entries: readonly AgentPickerEntry[]
}

export const useCommandBoxModel = create<CommandBoxModelState>(() => ({ pick: null, entries: [] }))

export function pickCommandBoxModel(pick: CommandBoxModelPick | null): void {
  useCommandBoxModel.setState({ pick })
}

export function noteCommandBoxPickerEntries(
  entries: readonly AgentPickerEntry[] | undefined
): void {
  if (entries && entries !== useCommandBoxModel.getState().entries) {
    useCommandBoxModel.setState({ entries })
  }
}

/** The models an agent offers here, as its own options panel lists them (no legacy ones). */
export function commandBoxModelChoices(entry: AgentPickerEntry): CommandBoxModelChoice[] {
  return agentPickerModels(entry, entry.defaultSurface)
    .filter((model) => !model.hidden && !model.isLegacy)
    .map((model) => ({ id: model.id, label: model.label }))
}

/** The model a send uses: this task's pick, else the agent's saved choice, else its default. */
export function commandBoxModelFor(
  entry: AgentPickerEntry,
  pick: CommandBoxModelPick | null
): CommandBoxModelChoice | null {
  const models = agentPickerModels(entry, entry.defaultSurface).filter((model) => !model.isLegacy)
  const saved = (entry.defaultSurface === 'chat' ? entry.structured : entry.terminal).model
  const id = pick?.agent === entry.agent ? pick.model : saved
  const found =
    (id ? models.find((model) => model.id === id) : undefined) ??
    (id ? undefined : models.find((model) => model.isDefault))
  return found ? { id: found.id, label: found.label } : null
}

/** The pick for one agent, when there is one: what its "Ask" row launches with. */
export function commandBoxPickFor(
  agent: TuiAgent,
  pick: CommandBoxModelPick | null
): string | null {
  return pick?.agent === agent ? pick.model : null
}
