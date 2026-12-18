// Forca fork (fleet/plans/start-box-results.md, step 4): the agent chip under the Start box. It
// shows the default agent, the same one Settings sets. Its menu has the recent setups on top, which
// launch at once and leave the default alone, then every agent ready on this host: a pick makes it
// the default, so the "Ask ‹agent›" rows and Enter on the empty box follow it. The command box's
// toolbar (fleet/plans/command-box.md) can take the same chip.
import React from 'react'
import { ChevronDown } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import type { NewTabAgentMenuModel } from '@/components/agent/launch-menu/new-tab-agent-menu-model'
import type { NewTabAgentMenuRow } from '../../../../shared/agent-launch/picker/agent-launch-picker-rows'
import type { AgentPickerDraft } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { StartBoxRecentSetups } from './StartBoxRecentSetups'
import { START_BOX_NO_PICK_ATTR, startBoxSearchField } from './start-box-keys'
import { useStartBox } from './start-box-store'
import { setStartBoxDefaultAgent } from './start-box-default-agent'
import { startBoxAgents, startBoxCurrentAgent } from './start-box-agents'

type RunLaunch = (row: NewTabAgentMenuRow, draft?: AgentPickerDraft) => boolean | Promise<boolean>

/** Puts the cursor back in the box's text field when the chip's menu closes. */
function focusBoxField(): void {
  const field = startBoxSearchField(
    useStartBox.getState().listSlot?.querySelector('input[role="combobox"]') ?? null
  )
  field?.focus({ preventScroll: true })
}

export function StartBoxAgentChip({
  model,
  runLaunch,
  onLaunched
}: {
  model: NewTabAgentMenuModel
  runLaunch: RunLaunch
  /** Closes the box once a recent setup has started. */
  onLaunched: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const agents = startBoxAgents(model)
  const current = startBoxCurrentAgent(model, agents)
  if (!current) {
    return null
  }
  const launch: RunLaunch = (row, draft) => {
    const started = runLaunch(row, draft)
    if (started !== false) {
      onLaunched()
    }
    return started
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          tabIndex={-1}
          data-testid="start-box-agent-chip"
          {...{ [START_BOX_NO_PICK_ATTR]: '' }}
          data-agent={current.agent}
          aria-label={t('fleet.startBox.agentChip', 'Default agent: {{agent}}', {
            agent: current.label
          })}
          className="flex h-6 min-w-0 items-center gap-1 rounded-md px-1.5 text-[11.5px] text-muted-foreground outline-hidden hover:bg-black/8 hover:text-foreground data-[state=open]:bg-black/8 data-[state=open]:text-foreground dark:hover:bg-white/14 dark:data-[state=open]:bg-white/14"
        >
          <AgentIcon agent={current.agent} size={13} />
          <span className="min-w-0 truncate">{current.label}</span>
          <ChevronDown className="size-3 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={4}
        className="w-56"
        data-testid="start-box-agent-menu"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          focusBoxField()
        }}
      >
        <StartBoxRecentSetups model={model} runLaunch={launch} />
        <DropdownMenuLabel>{t('fleet.startBox.defaultAgent', 'Default agent')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          // Picking the default opens nothing, so the box must not note where a new view lands.
          {...{ [START_BOX_NO_PICK_ATTR]: '' }}
          value={current.agent}
          onValueChange={(value) => {
            const next = agents.find((entry) => entry.agent === value)
            if (next) {
              setStartBoxDefaultAgent(model, next.agent)
            }
          }}
        >
          {agents.map((entry) => (
            <DropdownMenuRadioItem key={entry.agent} value={entry.agent}>
              <AgentIcon agent={entry.agent} size={14} />
              <span className="min-w-0 flex-1 truncate">{entry.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
