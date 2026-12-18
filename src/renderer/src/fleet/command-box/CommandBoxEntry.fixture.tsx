import { DndContext } from '@dnd-kit/core'
import { defineFixture } from '../../component-fixtures/component-fixture'
import type { Repo } from '../../../../shared/repository/repo-types'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { makeUnifiedTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { makeTab } from '@/store/terminals/testing/terminal-tab.test-fixture'
import TabBar from '@/components/tab-bar/TabBar'
import { useCommandBoxFlag } from './command-box-flag'

// Forca fork (fleet/plans/command-box.md, step 2): the "+" entry with the command box on, one
// sigil typed per fixture.
const WORKSPACE_ID = 'command-box-fixture'
const GROUP_ID = 'command-box-group'
const repo: Repo = {
  id: 'repo-1',
  path: '/workspace/forca',
  displayName: 'forca',
  badgeColor: '#3b82f6',
  addedAt: 0
}
const worktree = makeWorktree({ id: WORKSPACE_ID, repoId: repo.id, path: '/workspace/forca' })
const tab = makeTab({
  id: 'term-0',
  worktreeId: WORKSPACE_ID,
  title: 'Claude',
  launchAgent: 'claude'
})
const unifiedTab = makeUnifiedTab({
  id: 'utab-0',
  entityId: tab.id,
  groupId: GROUP_ID,
  worktreeId: WORKSPACE_ID,
  label: tab.title,
  sortOrder: 0
})
const noop = (): void => {}
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 250))

async function openAndType(frame: HTMLElement, query: string): Promise<void> {
  const trigger = frame.querySelector<HTMLButtonElement>(
    '[data-contextual-tour-target="tab-create-menu"]'
  )
  trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
  trigger?.click()
  await settle()
  const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')
  if (input) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, query)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  await settle()
}

function typed(query: string) {
  return defineFixture({
    width: 560,
    store: {
      activeWorktreeId: WORKSPACE_ID,
      activeTabId: tab.id,
      activeTabType: 'terminal',
      activeGroupIdByWorktree: { [WORKSPACE_ID]: GROUP_ID },
      repos: [repo],
      worktreesByRepo: { [repo.id]: [worktree] },
      localDetectedAgentIdsByContext: { host: ['claude', 'codex'] },
      ensureDetectedAgents: async () => ['claude', 'codex'],
      tabsByWorktree: { [WORKSPACE_ID]: [tab] },
      groupsByWorktree: {
        [WORKSPACE_ID]: [
          makeTabGroup({
            id: GROUP_ID,
            worktreeId: WORKSPACE_ID,
            activeTabId: 'utab-0',
            tabOrder: ['utab-0']
          })
        ]
      },
      unifiedTabsByWorktree: { [WORKSPACE_ID]: [unifiedTab] }
    },
    setup: () => useCommandBoxFlag.setState({ on: true }),
    render: () => (
      <DndContext>
        <div className="@container/tab-strip h-8 bg-card">
          <TabBar
            tabs={[tab]}
            activeTabId={tab.id}
            activeTabType="terminal"
            worktreeId={WORKSPACE_ID}
            groupId={GROUP_ID}
            groupActiveTabId="utab-0"
            expandedPaneByTabId={{}}
            showAgentLaunchItems
            onActivate={noop}
            onClose={noop}
            onCloseOthers={noop}
            onCloseToRight={noop}
            onCloseToLeft={noop}
            onNewTerminalTab={noop}
            onNewBrowserTab={noop}
            onOpenEntry={async () => {}}
            onSetCustomTitle={noop}
            onSetTabColor={noop}
            onTogglePaneExpand={noop}
          />
        </div>
      </DndContext>
    ),
    interact: (frame) => openAndType(frame, query)
  })
}

export const webKeyword = typed('gh react hooks')
export const runCommand = typed('!pnpm test')
export const sum = typed('=(2+3)^2 / 4')
export const commands = typed('/')
export const sentence = typed('why does the start box open twice?')
