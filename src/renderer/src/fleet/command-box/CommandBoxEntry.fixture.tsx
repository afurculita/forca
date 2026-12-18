import { DndContext } from '@dnd-kit/core'
import { defineFixture } from '../../component-fixtures/component-fixture'
import type { Repo } from '../../../../shared/repository/repo-types'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { makeUnifiedTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { makeTab } from '@/store/terminals/testing/terminal-tab.test-fixture'
import TabBar from '@/components/tab-bar/TabBar'
import type { AppState } from '@/store/types'
import { useCommandBoxFlag } from './command-box-flag'
import { SidebarStartBox } from '../start-box/SidebarStartBox'
import { useStartBox } from '../start-box/start-box-store'
import { nativeChatLaunchPromptDraftScopeKey } from '@/components/native-chat/drafts/native-chat-launch-draft-source'
import { updateNativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-store'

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

const STORE: Partial<AppState> = {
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
}

function PaneTabBar(): React.JSX.Element {
  return (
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
  )
}

function typed(query: string) {
  return defineFixture({
    width: 560,
    store: STORE,
    setup: () => useCommandBoxFlag.setState({ on: true }),
    render: () => (
      <DndContext>
        <div className="@container/tab-strip h-8 bg-card">
          <PaneTabBar />
        </div>
      </DndContext>
    ),
    interact: (frame) => openAndType(frame, query)
  })
}

/** Types into the Start box's chat input; each \n is a line break, as ⇧Enter makes. */
async function typeInBox(text: string): Promise<void> {
  // Opened once the box is on screen, as ⌘T does: the list measures the box when it opens.
  useStartBox.setState({ groupId: GROUP_ID })
  await settle()
  const editor = document.querySelector<HTMLElement>(
    '[data-testid="command-box-composer"] [contenteditable="true"]'
  )
  editor?.focus()
  text.split('\n').forEach((line, index) => {
    if (index > 0) {
      document.execCommand('insertLineBreak')
    }
    document.execCommand('insertText', false, line)
  })
  await settle()
}

// Step 3: the Start box with the chat input as its text field, over a sidebar 300px wide.
function boxed(text: string) {
  return defineFixture({
    width: 300,
    store: STORE,
    setup: () => {
      useCommandBoxFlag.setState({ on: true })
      useStartBox.setState({ ownList: true, groupId: null, target: null, alt: false })
      // Shots share one page: start each with an empty box.
      updateNativeChatComposerDraft(
        nativeChatLaunchPromptDraftScopeKey(WORKSPACE_ID, 'forca-command-box'),
        { text: '', images: [] },
        'immediate'
      )
    },
    render: () => (
      <DndContext>
        <div data-forca-space-sidebar="" className="relative h-[420px] w-[300px] bg-sidebar">
          <SidebarStartBox />
        </div>
        <div className="@container/tab-strip pointer-events-none absolute top-0 left-[400px] h-8 w-[400px] opacity-0">
          <PaneTabBar />
        </div>
      </DndContext>
    ),
    interact: () => typeInBox(text)
  })
}

export const webKeyword = typed('gh react hooks')
export const runCommand = typed('!pnpm test')
export const sum = typed('=(2+3)^2 / 4')
export const commands = typed('/')
export const sentence = typed('why does the start box open twice?')

export const boxEmpty = boxed('')
export const boxRun = boxed('!pnpm test')
export const boxMessage = boxed('fix the flaky start box test\nand explain why it failed')
export const boxSlash = boxed('/')
