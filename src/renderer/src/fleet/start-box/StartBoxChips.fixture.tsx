// Forca fork (fleet/plans/start-box-results.md, steps 3 and 4): the row under the Start box in its
// sidebar list: the agent chip on the left, the kind chips on the right while the box is empty.
import React from 'react'
import { FilePlus, FileText, Globe, TerminalSquare } from 'lucide-react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import type { NewTabAgentMenuModel } from '@/lib/agent-session/launch/new-tab/new-tab-agent-menu-model'
import type { TabBarCreateRowItem } from '@/components/tab-bar/create-menu/tab-bar-create-row-item'
import { StartBoxAgentChip } from './StartBoxAgentChip'
import { StartBoxKindChips } from './StartBoxKindChips'

const MODEL: NewTabAgentMenuModel = {
  state: 'settled',
  rows: [
    { kind: 'chat', agent: 'claude' },
    { kind: 'cli', agent: 'codex' },
    { kind: 'cli', agent: 'gemini' }
  ],
  detection: {} as Extract<NewTabAgentMenuModel, { state: 'settled' }>['detection'],
  defaultTuiAgent: 'claude'
}

const ICON = 'size-4'
const ITEMS: TabBarCreateRowItem[] = [
  { id: 'terminal', label: 'New Terminal', icon: <TerminalSquare className={ICON} />, run() {} },
  { id: 'browser', label: 'New Browser Tab', icon: <Globe className={ICON} />, run() {} },
  { id: 'markdown', label: 'New Markdown', icon: <FilePlus className={ICON} />, run() {} },
  { id: 'open-markdown', label: 'Open Markdown...', icon: <FileText className={ICON} />, run() {} }
]

function Row({ empty }: { empty: boolean }): React.JSX.Element {
  return (
    <div className="h-[340px] bg-background p-4">
      <div className="w-[248px] overflow-hidden rounded-[9px] border border-foreground/25 bg-popover text-[12.5px] shadow-sm">
        <div className="flex h-[30px] items-center px-2.5 text-muted-foreground">
          {empty ? 'Search open tabs, history, files…' : 'fix the cookie path'}
        </div>
        <StartBoxKindChips
          agent={<StartBoxAgentChip model={MODEL} runLaunch={() => true} onLaunched={() => {}} />}
          showKinds={empty}
          items={ITEMS}
          layoutSetting="newTabMenuLayout"
          onDone={() => {}}
        />
      </div>
    </div>
  )
}

/** The empty box: the agent chip and the kind chips. */
export const empty = defineFixture({ width: 300, render: () => <Row empty /> })

/** Text typed: the kinds go, the agent chip stays. */
export const typed = defineFixture({ width: 300, render: () => <Row empty={false} /> })

/** The agent chip's menu: the default agent checked, the other ready agents below. */
export const agentMenu = defineFixture({
  width: 300,
  render: () => <Row empty />,
  interact: async () => {
    const chip = document.querySelector<HTMLElement>('[data-testid="start-box-agent-chip"]')
    chip?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
})
