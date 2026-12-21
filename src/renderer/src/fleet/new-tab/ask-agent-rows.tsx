import React from 'react'
import { Search } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import {
  buildAgentPickerLaunchOptions,
  configuredAgentPickerLaunchOption,
  tabAgentLaunchOptionDisabled,
  type TabAgentLaunchOption
} from '@/components/tab-bar/create-entry/tab-agent-launch-options'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import {
  agentPickerDraft,
  type AgentPickerEntry
} from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import {
  commandBoxModelChoices,
  commandBoxModelFor,
  commandBoxPickFor,
  useCommandBoxModel,
  type CommandBoxModelPick
} from '../command-box/command-box-model-pick'

// Forca: typed text in the "+" menu can start an agent chat with that text as its first prompt.
const ASK_ID_PREFIX = 'forca-ask:'
const MAX_ASK_AGENTS = 3

export function isAskAgentOption(option: TabAgentLaunchOption): boolean {
  return option.id?.startsWith(ASK_ID_PREFIX) ?? false
}

function askAgentOptions(
  entries: readonly AgentPickerEntry[],
  prompt: string,
  terminalPending: boolean | undefined,
  pick: CommandBoxModelPick | null
): TabAgentLaunchOption[] {
  return buildAgentPickerLaunchOptions(entries)
    .filter((option) => !option.disabled)
    .slice(0, MAX_ASK_AGENTS)
    .flatMap((option) => {
      const entry = option.pickerEntry
      if (!entry) {
        return []
      }
      // The command box's chip can pick this agent's model for the next send (FOR-467).
      const model = commandBoxPickFor(entry.agent, pick)
      // The row's › panel ticks the model the chip shows, even when none was picked (FOR-469).
      const shown = model ?? commandBoxModelFor(entry, pick)?.id
      const base = agentPickerDraft(entry)
      const configured = configuredAgentPickerLaunchOption(
        option,
        { ...base, prompt, ...(shown ? { choices: { ...base.choices, model: shown } } : {}) },
        terminalPending
      )
      // The › panel opens with the typed text as its prompt (fillAgentLaunchPrompt, FOR-469).
      return [
        {
          ...configured,
          id: `${ASK_ID_PREFIX}${option.agent}`,
          ...(model ? { preset: { model } } : {})
        }
      ]
    })
}

/** A sentence leads with the agents; a single word keeps files, tabs and URLs first. */
function asksLead(prompt: string, firstEntryKind: string | undefined): boolean {
  return /\s/.test(prompt) && (firstEntryKind === undefined || firstEntryKind === 'search')
}

export function withAskAgentRows(
  rows: ActiveOption[],
  entries: readonly AgentPickerEntry[] | undefined,
  query: string,
  terminalPending: boolean | undefined,
  firstEntryKind: string | undefined,
  pick: CommandBoxModelPick | null = null
): ActiveOption[] {
  const prompt = query.trim()
  if (!prompt || !entries?.length) {
    return rows
  }
  const lead = asksLead(prompt, firstEntryKind)
  // Typing an agent's name already lists that agent; an extra "Ask" row would only repeat it.
  if (!lead && rows.some((row) => row.kind === 'agent')) {
    return rows
  }
  const asks = askAgentOptions(entries, prompt, terminalPending, pick)
    .sort(
      (left, right) =>
        Number(tabAgentLaunchOptionDisabled(left)) - Number(tabAgentLaunchOptionDisabled(right))
    )
    .map((option) => ({ kind: 'agent' as const, option }))
  return lead ? [...asks, ...rows] : [...rows, ...asks]
}

export function askAgentPresentation(option: TabAgentLaunchOption): {
  detail: string
  icon: React.ReactNode
  label: string
  showDetail: boolean
} {
  return {
    detail: option.setup?.prompt ?? '',
    // The mark lets ⌃Enter find the first "Ask" row (start-box-keys.ts).
    icon: (
      <span data-command-box-ask="agent" className="contents">
        <AgentIcon agent={option.agent} size={16} />
      </span>
    ),
    // A model picked for this task shows in the row: "Ask Claude · Fable".
    label: option.preset?.model
      ? `Ask ${option.label} · ${pickedModelLabel(option.agent, option.preset.model)}`
      : `Ask ${option.label}`,
    showDetail: true
  }
}

function pickedModelLabel(agent: TuiAgent, model: string): string {
  const entry = useCommandBoxModel.getState().entries.find((item) => item.agent === agent)
  return (entry && commandBoxModelChoices(entry).find((item) => item.id === model)?.label) ?? model
}

/** The search icon at the start of the "+" menu's search box. */
export function OmniboxSearchIcon(): React.JSX.Element {
  return <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
}
