// Forca fork: the Start box's agent options open inline, under the agent row, in the same list.
import React from 'react'
import { Terminal } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { AgentLaunchPickerMenu } from '@/components/agent/AgentLaunchPickerMenu'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type { AgentSessionModelOption } from '../../../../shared/agent-session/options/model-catalog/agent-session-model-option'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { AgentSetupInlineContext } from './agent-setup-inline'

const EFFORTS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' }
]

function model(id: string, label: string, isDefault = false): AgentSessionModelOption {
  return { id, label, isDefault, efforts: EFFORTS, defaultEffort: 'medium' }
}

function entry(
  agent: TuiAgent,
  label: string,
  models: AgentSessionModelOption[]
): AgentPickerEntry {
  return {
    agent,
    label,
    rows: [{ kind: 'cli', agent, chat: true }],
    surfaces: ['chat', 'terminal'],
    defaultSurface: 'terminal',
    terminal: {},
    structured: {},
    catalog: { origin: 'probe', fetchedAt: 1, listingNamesConfiguredModel: true, models },
    catalogRead: 'settled'
  }
}

const ENTRIES: AgentPickerEntry[] = [
  entry('claude', 'Claude', [
    model('claude-opus-5-5', 'Opus 5.5', true),
    model('claude-sonnet-5-5', 'Sonnet 5.5'),
    model('claude-haiku-5-5', 'Haiku 5.5')
  ]),
  entry('codex', 'Codex', [model('gpt-5.4', 'GPT-5.4', true)])
]

function StartBoxMenu(): React.JSX.Element {
  return (
    <div className="h-[760px] bg-background p-4">
      <AgentSetupInlineContext.Provider value="menu">
        <DropdownMenu open modal={false}>
          <DropdownMenuTrigger className="sr-only">+</DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[26rem]">
            <AgentLaunchPickerMenu
              model={{
                state: 'settled',
                rows: ENTRIES.flatMap((row) => row.rows),
                detection: {
                  detectedIds: ENTRIES.map((row) => row.agent),
                  isLoading: false,
                  isRefreshing: false,
                  detectionFailed: false,
                  needsServerUpdate: false,
                  refresh: async () => ENTRIES.map((row) => row.agent)
                }
              }}
              entries={ENTRIES}
              hideSearch
              runLaunch={() => true}
            />
            <div className="flex items-center gap-2 px-2 py-1.5 text-sm">
              <Terminal className="size-4" />
              Terminal
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </AgentSetupInlineContext.Provider>
    </div>
  )
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 250))

/** The agent rows with their ›, before any is opened. */
export const closed = defineFixture({
  width: 520,
  render: () => <StartBoxMenu />
})

/** Claude's › clicked: its options open under the row and the rows below move down. */
export const claudeOpen = defineFixture({
  width: 520,
  render: () => <StartBoxMenu />,
  interact: async () => {
    document.querySelector<HTMLElement>('[aria-label="Configure Claude"]')?.click()
    await settle()
  }
})
