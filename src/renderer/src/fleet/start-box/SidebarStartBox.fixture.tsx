// Forca fork: the sidebar Start box (fleet/plans/launcher-sidebar.md, step 6) in its states, and
// the dashed row a tree shows where the next view lands.
import { defineFixture } from '../../component-fixtures/component-fixture'
import { makeTabGroup, makeUnifiedTab } from '@/store/slices/tabs/tab-group.test-fixture'
import type { AppState } from '@/store/types'
import { SidebarStartBox } from './SidebarStartBox'
import { StartBoxLandingRow } from './StartBoxLandingRow'
import { useStartBox } from './start-box-store'

const WORKTREE = 'repo-1::/work/app'
const GROUP = 'g'

const devServer = makeUnifiedTab({
  id: 'tab-dev',
  worktreeId: WORKTREE,
  groupId: GROUP,
  contentType: 'terminal',
  label: 'pnpm dev'
})

const STORE: Partial<AppState> = {
  activeWorktreeId: WORKTREE,
  unifiedTabsByWorktree: { [WORKTREE]: [devServer] },
  groupsByWorktree: {
    [WORKTREE]: [
      makeTabGroup({
        id: GROUP,
        worktreeId: WORKTREE,
        activeTabId: devServer.id,
        tabOrder: [devServer.id]
      })
    ]
  },
  activeGroupIdByWorktree: { [WORKTREE]: GROUP }
}

/** The box's state: closed, open and aimed at the view on screen, or open with ⌥ held. */
function boxState(state: 'closed' | 'open' | 'alt'): () => void {
  return () =>
    useStartBox.setState({
      groupId: state === 'closed' ? null : GROUP,
      target: null,
      alt: state === 'alt'
    })
}

function TreeRow({ label, depth }: { label: string; depth: number }): React.JSX.Element {
  return (
    <div
      className="flex h-6 items-center rounded-md pe-1.5 text-xs text-muted-foreground"
      style={{ paddingInlineStart: 6 + depth * 12 }}
    >
      {label}
    </div>
  )
}

/** The placeholder, before a click or ⌘T. */
export const idle = defineFixture({
  width: 260,
  store: STORE,
  setup: boxState('closed'),
  render: () => <SidebarStartBox />
})

/** Open: the box says where a new view goes, with the ⌥ hint for a new room. */
export const aimed = defineFixture({
  width: 260,
  store: STORE,
  setup: boxState('open'),
  render: () => <SidebarStartBox />
})

/** ⌥ held: the next view starts a room of its own. */
export const newRoom = defineFixture({
  width: 260,
  store: STORE,
  setup: boxState('alt'),
  render: () => <SidebarStartBox />
})

/** The tree under the open box: a dashed row under the view the box is aimed at. */
export const landing = defineFixture({
  width: 260,
  store: STORE,
  setup: boxState('open'),
  render: () => (
    <div className="flex flex-col">
      <SidebarStartBox />
      <div className="flex flex-col px-1">
        <TreeRow label="Fix the login redirect" depth={0} />
        <TreeRow label="pnpm dev" depth={1} />
        <StartBoxLandingRow indent={6 + 2 * 12} newRoom={false} />
        <TreeRow label="localhost:5173" depth={1} />
      </div>
    </div>
  )
})

/** With ⌥ held, the dashed row sits at the top of the list as a new room. */
export const landingNewRoom = defineFixture({
  width: 260,
  store: STORE,
  setup: boxState('alt'),
  render: () => (
    <div className="flex flex-col">
      <SidebarStartBox />
      <div className="flex flex-col px-1">
        <StartBoxLandingRow indent={6} newRoom />
        <TreeRow label="Fix the login redirect" depth={0} />
        <TreeRow label="pnpm dev" depth={1} />
      </div>
    </div>
  )
})
