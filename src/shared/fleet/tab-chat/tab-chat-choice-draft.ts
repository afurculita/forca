// Forca fork: the tab chat's saved choice to and from the chat page picker's draft, and the launch
// inputs a new room agent starts with (fleet/plans/tab-chat.md, step 6).
import type { TuiAgent } from '../../agent-launch/catalog/tui-agent'
import {
  agentPickerEffectiveChoices,
  agentPickerLaunchInputs,
  type AgentPickerDraft,
  type AgentPickerEntry
} from '../../agent-launch/picker/agent-launch-picker'
import type { AgentLaunchInputViews } from '../../agent-launch/choices/agent-launch-choices'
import { ULTRACODE_EFFORT, type TabChatChoice } from './tab-chat-choice'

const STANDARD_TIER = 'default'

/** The picker's value for this choice: model, effort (or Ultracode) and speed, opening as a chat. */
export function tabChatChoiceDraft(choice: TabChatChoice): AgentPickerDraft {
  const options: Record<string, string> = {}
  const effort = choice.ultracode ? ULTRACODE_EFFORT : choice.effort
  if (effort) {
    options.effort = effort
  }
  if (choice.serviceTier) {
    options.serviceTier = choice.serviceTier
  } else if (choice.fast) {
    options.fastMode = 'true'
  }
  return {
    agent: choice.agent,
    surface: 'chat',
    choices: {
      ...(choice.model ? { model: choice.model } : {}),
      ...(Object.keys(options).length > 0 ? { options } : {})
    }
  }
}

function isFastTier(tier: string): boolean {
  return tier.toLowerCase() === 'fast'
}

/** The choice a pick makes. A pick of the agent alone starts it on its own defaults. */
export function tabChatChoiceFromPick(
  previous: TabChatChoice,
  agent: TuiAgent,
  draft?: AgentPickerDraft,
  entry?: AgentPickerEntry
): TabChatChoice {
  if (!draft) {
    return agent === previous.agent ? previous : { agent, fast: false, ultracode: false }
  }
  const choices = entry ? agentPickerEffectiveChoices(entry, draft) : draft.choices
  const options = choices.options ?? {}
  const ultracode = options.effort === ULTRACODE_EFFORT
  // Ultracode keeps the level under it, which quick answers use and switching it off gives back.
  const effort = ultracode
    ? agent === previous.agent
      ? previous.effort
      : undefined
    : options.effort
  const tier = options.serviceTier
  const serviceTier = tier && tier !== STANDARD_TIER ? tier : undefined
  const fast = serviceTier ? isFastTier(serviceTier) : options.fastMode === 'true'
  const listed =
    entry && entry.catalog.origin !== 'unknown'
      ? entry.catalog.models.find((model) =>
          choices.model ? model.id === choices.model : model.isDefault
        )
      : undefined
  const modelLabel = choices.model
    ? (listed?.label ??
      (agent === previous.agent && choices.model === previous.model
        ? previous.modelLabel
        : undefined))
    : listed?.label
  const effortLabel = effort
    ? (listed?.efforts.find((level) => level.value === effort)?.label ??
      (agent === previous.agent && effort === previous.effort ? previous.effortLabel : undefined))
    : undefined
  return {
    agent,
    ...(choices.model ? { model: choices.model } : {}),
    ...(effort ? { effort } : {}),
    fast,
    ultracode,
    ...(serviceTier ? { serviceTier } : {}),
    ...(modelLabel ? { modelLabel } : {}),
    ...(effortLabel ? { effortLabel } : {})
  }
}

/** What a new room agent starts with, as a new chat from the chat page's picker would. */
export function tabChatLaunchInputs(choice: TabChatChoice): AgentLaunchInputViews {
  return agentPickerLaunchInputs(tabChatChoiceDraft(choice))
}
