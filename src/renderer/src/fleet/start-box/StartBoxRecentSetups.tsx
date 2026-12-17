// Forca fork: up to three recent agent setups at the top of the menu's agent rows
// (fleet/plans/launcher-sidebar.md). One click starts the same agent with the same choices.
import React from 'react'
import { History } from 'lucide-react'
import { DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { getCatalogEntry } from '@/components/agent/launch-menu/use-tab-agent-menu-launch'
import type { NewTabAgentMenuModel } from '@/components/agent/launch-menu/new-tab-agent-menu-model'
import { useTranslate } from '@/i18n/use-translate'
import {
  agentMenuRowSupportsChat,
  type NewTabAgentMenuRow
} from '../../../../shared/agent-launch/picker/agent-launch-picker-rows'
import { listAgentMenuRows } from '../../../../shared/agent-launch/picker/agent-launch-picker-listing'
import type { AgentPickerDraft } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { recentSetupKey, recentSetupParts, type RecentSetup } from './recent-setups-model'
import { useRecentSetups } from './recent-setups-store'

/** The ready row that starts this setup's agent on its surface, if this host has one. */
export function rowForRecentSetup(
  rows: readonly NewTabAgentMenuRow[],
  setup: RecentSetup
): NewTabAgentMenuRow | null {
  // Ready: starts the agent as it is on this host, not a chat that installs it first.
  const ready = listAgentMenuRows(rows).filter(
    (row) =>
      row.agent === setup.agent &&
      (row.kind === 'cli' || row.kind === 'terminal' || (row.kind === 'chat' && !row.setup))
  )
  const chat = ready.find((row) => row.kind === 'chat')
  const terminal = ready.find((row) => row.kind !== 'chat')
  if (setup.surface === 'chat') {
    return chat ?? ready.find(agentMenuRowSupportsChat) ?? null
  }
  return terminal ?? null
}

export function StartBoxRecentSetups({
  model,
  runLaunch
}: {
  model: NewTabAgentMenuModel
  runLaunch: (row: NewTabAgentMenuRow, draft?: AgentPickerDraft) => boolean | Promise<boolean>
}): React.JSX.Element | null {
  const t = useTranslate()
  const list = useRecentSetups((state) => state.list)
  if (model.state !== 'settled') {
    return null
  }
  const shown = list.flatMap((setup) => {
    const row = rowForRecentSetup(model.rows, setup)
    return row ? [{ setup, row }] : []
  })
  if (shown.length === 0) {
    return null
  }
  return (
    <>
      <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
        {t('fleet.startBox.recent', 'Recent setups')}
      </DropdownMenuLabel>
      {shown.map(({ setup, row }) => {
        const label = [getCatalogEntry(setup.agent)?.label ?? setup.agent]
          .concat(recentSetupParts(setup))
          .join(' · ')
        return (
          <DropdownMenuItem
            key={recentSetupKey(setup)}
            variant="launch"
            data-start-box-recent={setup.agent}
            title={label}
            onSelect={(event) => {
              const draft: AgentPickerDraft = {
                agent: setup.agent,
                surface: setup.surface,
                choices: setup.choices,
                arguments: setup.arguments
              }
              if (runLaunch(row, draft) === false) {
                event.preventDefault()
              }
            }}
          >
            <AgentIcon agent={setup.agent} size={14} />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <History className="size-3 shrink-0 text-muted-foreground" />
          </DropdownMenuItem>
        )
      })}
    </>
  )
}
