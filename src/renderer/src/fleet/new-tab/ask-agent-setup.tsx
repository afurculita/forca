// Forca fork (fleet/plans/command-box.md, FOR-469): the launch panel an "Ask ‹agent›" row opens
// with its › (or →). A blind study found it lost the typed task and named no model; it now opens
// with the box's text as its prompt and the box's model ticked. Its effort and Fast controls get a
// short tip.
import React from 'react'
import { CircleHelp } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { nativeChatLaunchPromptDraftScopeKey } from '@/components/native-chat/drafts/native-chat-launch-draft-source'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type { SessionOptionDescriptor } from '../../../../shared/native-chat/input/native-chat-session-options'
import type { AgentPickerSurface } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { useAgentSetupInline } from '../start-box/agent-setup-inline'

type AgentActiveOption = Extract<ActiveOption, { kind: 'agent' }>

/**
 * The agent row behind a row that launches an agent: the row itself, or the command box's "Ask"
 * row, which sends the box's message on Enter but opens the same launch panel from its ›.
 */
export function setupAgentOption(option: ActiveOption): AgentActiveOption | null {
  if (option.kind === 'agent') {
    return option
  }
  if (option.kind === 'forca' && option.option.row.kind === 'ask') {
    return { kind: 'agent', option: option.option.row.option }
  }
  return null
}

/** Puts the typed task into the launch panel's prompt, unless it already holds that text. */
export function fillAgentLaunchPrompt(entry: AgentPickerEntry, prompt: string | undefined): void {
  const text = prompt?.trim()
  if (!text) {
    return
  }
  // The same key as agentLaunchPromptScopeKey, which lives in the panel's lazily loaded composer.
  const scopeKey = nativeChatLaunchPromptDraftScopeKey(
    entry.worktreeId ?? '',
    entry.agent,
    entry.rows[0]?.executionHostId ?? 'local'
  )
  if (readNativeChatComposerDraft(scopeKey).text.trim() === text) {
    return
  }
  updateNativeChatComposerDraft(scopeKey, { text, images: [] }, 'immediate')
}

/** A "?" after the effort and Fast controls that says what they do. */
export function LaunchOptionTips({
  optionRows
}: {
  optionRows: readonly SessionOptionDescriptor[]
}): React.JSX.Element | null {
  const t = useTranslate()
  const effort = optionRows.some((row) => row.category === 'thought_level')
  const fast = optionRows.some((row) => row.id === 'fastMode' || row.id === 'serviceTier')
  if (!effort && !fast) {
    return null
  }
  const lines = [
    effort
      ? t(
          'fleet.launchPanel.effortTip',
          'Effort: how long the model thinks before it answers. Default lets the agent choose.'
        )
      : null,
    fast
      ? t(
          'fleet.launchPanel.fastTip',
          'Fast: quicker replies from the same model, at a higher cost.'
        )
      : null
  ].filter((line): line is string => line !== null)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-testid="launch-option-tips"
          aria-label={lines.join(' ')}
          className="ml-1 flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
        >
          <CircleHelp className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-64">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * In the Start box the panel is narrow: both launch buttons take a full line with their full name
 * ("Launch in chat", "Launch in terminal"), instead of a cut-off "La…". Null elsewhere.
 */
export function useInlineLaunchButtons(): {
  name: (surface: AgentPickerSurface) => string
  rowClassName: string
  buttonClassName: string
} | null {
  const t = useTranslate()
  if (!useAgentSetupInline()) {
    return null
  }
  return {
    name: (surface) =>
      surface === 'chat'
        ? t('fleet.launchPanel.launchInChat', 'Launch in chat')
        : t('fleet.launchPanel.launchInTerminal', 'Launch in terminal'),
    rowClassName: 'w-full flex-col items-stretch',
    buttonClassName: 'w-full justify-between'
  }
}
