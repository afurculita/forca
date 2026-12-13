import { DndContext } from '@dnd-kit/core'
import { defineFixture } from '../../component-fixtures/component-fixture'
import type { Repo } from '../../../../shared/repository/repo-types'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { makeUnifiedTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { makeTab } from '@/store/terminals/testing/terminal-tab.test-fixture'
import TabBar from '@/components/tab-bar/TabBar'

const WORKSPACE_ID = 'forca-omnibox-fixture'
const GROUP_ID = 'forca-omnibox-group'
const repo: Repo = {
  id: 'repo-1',
  path: '/workspace/forca',
  displayName: 'forca',
  badgeColor: '#3b82f6',
  addedAt: 0
}
const worktree = makeWorktree({ id: WORKSPACE_ID, repoId: repo.id, path: '/workspace/forca' })
const tabs = [makeTab({ id: 'term-0', worktreeId: WORKSPACE_ID, title: 'zsh' })]
const unifiedTabs = [
  makeUnifiedTab({
    id: 'utab-0',
    entityId: 'term-0',
    groupId: GROUP_ID,
    worktreeId: WORKSPACE_ID,
    label: 'zsh',
    sortOrder: 0
  })
]
const noop = (): void => {}
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 300))

async function openMenuAndType(frame: HTMLElement, query: string): Promise<void> {
  const trigger = frame.querySelector<HTMLButtonElement>(
    '[data-contextual-tour-target="tab-create-menu"]'
  )
  trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
  trigger?.click()
  await settle()
  const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')
  if (input && query) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, query)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  await settle()
}

function omniboxFixture(query: string) {
  return defineFixture({
    width: 640,
    store: {
      activeWorktreeId: WORKSPACE_ID,
      activeTabId: 'term-0',
      activeTabType: 'terminal',
      activeGroupIdByWorktree: { [WORKSPACE_ID]: GROUP_ID },
      repos: [repo],
      worktreesByRepo: { [repo.id]: [worktree] },
      localDetectedAgentIdsByContext: { host: ['claude', 'codex'] },
      ensureDetectedAgents: async () => ['claude', 'codex'],
      tabsByWorktree: { [WORKSPACE_ID]: tabs },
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
      unifiedTabsByWorktree: { [WORKSPACE_ID]: unifiedTabs }
    },
    render: () => (
      <DndContext>
        <div className="@container/tab-strip h-8 bg-card">
          <TabBar
            tabs={tabs}
            activeTabId="term-0"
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
    interact: (frame) => openMenuAndType(frame, query)
  })
}

export const empty = omniboxFixture('')
export const sentence = omniboxFixture('how are chats shared')
export const singleWord = omniboxFixture('readme')
