// Forca fork: the tab chat's agent and model picker (fleet/plans/tab-chat.md, step 6). It is the
// chat page's own picker (search, agent rail, models, effort, Ultracode and Fast) over the one
// saved choice; the composer pill and Settings → Tab chat both open it.
import { useMemo, useState } from 'react'
import { ChevronDown, Zap } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { AgentVariantIcon } from '@/components/agent/icons/AgentVariantIcon'
import { AgentLaunchPickerDropdown } from '@/components/agent/AgentLaunchPickerDropdown'
import { useAgentPickerDraftScope } from '@/components/agent/agent-launch-picker-drafts'
import { useHarnessSwitcherEntries } from '@/components/native-chat/session/options/controls/use-harness-switcher-entries'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { TabChatChoice } from '../../../../shared/fleet/tab-chat/tab-chat-choice'
import {
  tabChatChoiceDraft,
  tabChatChoiceFromPick
} from '../../../../shared/fleet/tab-chat/tab-chat-choice-draft'
import { useTabChat } from './tab-chat-store'

type Translate = ReturnType<typeof useTranslate>

/** "Opus 5.5" and "High" (or "Ultracode"), as the chat page's composer names its pick. */
export function tabChatChoiceLabels(
  choice: TabChatChoice,
  t: Translate
): { model: string; effort: string | null } {
  const model = choice.modelLabel ?? choice.model ?? getAgentLabel(choice.agent)
  const effort = choice.ultracode
    ? t('fleet.tabChat.ultracode', 'Ultracode')
    : (choice.effortLabel ??
      (choice.effort ? choice.effort.charAt(0).toUpperCase() + choice.effort.slice(1) : null))
  return { model, effort }
}

function PickerBody({
  worktreeId,
  choice,
  onClose
}: {
  worktreeId?: string
  choice: TabChatChoice
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const draftScope = useAgentPickerDraftScope()
  const [paneAgent, setPaneAgent] = useState<TuiAgent>()
  // The chat page's switcher list: agents installed and turned on here, with their models.
  const { entries, loadingAgents } = useHarnessSwitcherEntries(
    { worktreeId, activeAgent: choice.agent, selectedAgent: choice.agent },
    paneAgent
  )
  const value = useMemo(() => tabChatChoiceDraft(choice), [choice])
  return (
    <AgentLaunchPickerDropdown
      entries={entries}
      loadingAgents={loadingAgents}
      agent={choice.agent}
      keptAgent={choice.agent}
      value={value}
      draftScope={draftScope}
      selectAgentOnTab
      browseOnTab
      variant="switcher"
      inPopover
      effortDefault={false}
      onPaneChange={setPaneAgent}
      onPick={(agent, draft, entry) => {
        const { choice: previous, setChoice } = useTabChat.getState()
        setChoice(tabChatChoiceFromPick(previous, agent, draft, entry))
      }}
      onClose={onClose}
      footer={
        <div
          data-tab-chat-picker-hint=""
          className="shrink-0 border-t border-border px-2.5 py-1.5 text-xs text-muted-foreground"
        >
          {t(
            'fleet.tabChat.pickerHint',
            'Quick answers use the model and effort. Fast and Ultracode apply when an agent starts.'
          )}
        </div>
      }
    />
  )
}

/**
 * The trigger reads like the chat page's ("✱ Opus 5.5 High ⌄"): a glass pill in the composer, an
 * outlined field in Settings. The picker mounts only while open, so a closed one reads nothing.
 */
export function TabChatModelPicker({
  worktreeId,
  variant
}: {
  worktreeId?: string
  variant: 'hud' | 'settings'
}): React.JSX.Element {
  const t = useTranslate()
  const choice = useTabChat((s) => s.choice)
  const [open, setOpen] = useState(false)
  const labels = tabChatChoiceLabels(choice, t)
  const name = t('fleet.tabChat.model', 'Agent and model')
  const hint = t(
    'fleet.tabChat.pickerHint',
    'Quick answers use the model and effort. Fast and Ultracode apply when an agent starts.'
  )
  const content = (
    <>
      <AgentVariantIcon agent={choice.agent} size={12} />
      <span className="min-w-0 truncate">{labels.model}</span>
      {labels.effort ? <span className="shrink-0 opacity-70">{labels.effort}</span> : null}
      {choice.fast ? (
        <Zap aria-label={t('fleet.tabChat.fast', 'Fast')} className="size-3 shrink-0" />
      ) : null}
      <ChevronDown aria-hidden className="size-3 shrink-0 opacity-60" />
    </>
  )
  const triggerProps = {
    'data-tab-chat-model': choice.model ?? choice.agent,
    'data-tab-chat-agent': choice.agent,
    'aria-label': `${name}: ${[labels.model, labels.effort].filter(Boolean).join(' ')}`,
    title: hint
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === 'hud' ? (
          <button type="button" data-hud-part="pill" className="max-w-56" {...triggerProps}>
            {content}
          </button>
        ) : (
          <Button type="button" variant="outline" size="sm" className="max-w-72" {...triggerProps}>
            {content}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        // Why end: the label changes under an open picker; only its right edge stays put.
        align="end"
        side={variant === 'hud' ? 'top' : 'bottom'}
        collisionPadding={8}
        data-tab-chat-picker=""
        className="flex w-[min(26rem,var(--radix-popover-content-available-width))] max-w-(--radix-popover-content-available-width) flex-col"
        onOpenAutoFocus={(event) => {
          const search =
            event.currentTarget instanceof HTMLElement
              ? event.currentTarget.querySelector<HTMLElement>('[cmdk-input]')
              : null
          if (search) {
            event.preventDefault()
            search.focus({ preventScroll: true })
          }
        }}
      >
        {open ? (
          <PickerBody worktreeId={worktreeId} choice={choice} onClose={() => setOpen(false)} />
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
