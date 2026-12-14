import { useEffect, useRef } from 'react'
import { DndContext } from '@dnd-kit/core'
import { defineFixture } from '../../component-fixtures/component-fixture'
import TabBar from '../../components/tab-bar/TabBar'
import { setBrowserAgentPageActive } from '../../components/browser-pane/agent-cursor/browser-agent-activity-state'
import { useAgentDrive } from './agent-drive-store'
import { applyDriveActivity, type PageDrive } from './agent-drive-model'
import { FleetAgentDriveTabIcon, FleetAgentDriveTabLabel } from './AgentDriveTab'
import { AgentDrivePageOverlay } from './AgentDrivePageOverlay'
import { placeFleetAgentCursorName } from './agent-cursor-name'

const WORKSPACE_ID = 'agent-drive-fixture'
const noop = (): void => {}

function seedPage(
  pageId: string,
  steps: string[],
  patch: Partial<PageDrive> = {}
): [string, PageDrive] {
  let page: PageDrive | undefined
  steps.forEach((label, index) => {
    page = applyDriveActivity(
      page,
      { browserPageId: pageId, worktreeId: WORKSPACE_ID, active: true, actionLabel: label },
      index
    )
  })
  if (!page) {
    throw new Error('A seeded page needs a step')
  }
  return [pageId, { ...page, ...patch }]
}

function seed(): void {
  const now = Date.now()
  useAgentDrive.setState({
    now,
    pages: Object.fromEntries([
      seedPage('working-page', ['opening a page', 'typing', 'clicking']),
      seedPage('held-page', ['typing'], { held: true }),
      seedPage('done-page', ['reading the page'], { active: false, endedAt: now })
    ])
  })
  setBrowserAgentPageActive('working-page', true, WORKSPACE_ID)
}

function browserTab(id: string, pageId: string, url: string, title: string) {
  return {
    id,
    worktreeId: WORKSPACE_ID,
    activePageId: pageId,
    pageIds: [pageId],
    url,
    title,
    loading: false,
    faviconUrl: null,
    canGoBack: false,
    canGoForward: false,
    loadError: null,
    createdAt: 0
  }
}

/** The needs-you state reads the chat's status, so it is drawn straight from the parts. */
function NeedsTab(): React.JSX.Element {
  return (
    <div
      data-fleet-agent-drive="needs"
      className="orca-agent-drive-tab relative flex h-pill w-56 items-center rounded-md border border-transparent bg-pill-bg px-2 text-xs"
    >
      <FleetAgentDriveTabIcon
        drive={{
          pageId: 'needs',
          state: 'needs',
          agent: 'codex',
          name: 'Codex',
          action: null,
          steps: [],
          worktreeId: null,
          chatTabId: null
        }}
      />
      <FleetAgentDriveTabLabel
        drive={{
          pageId: 'needs',
          state: 'needs',
          agent: 'codex',
          name: 'Codex',
          action: null,
          steps: [],
          worktreeId: null,
          chatTabId: null
        }}
        title="Sign in"
        className="min-w-0 truncate"
      />
    </div>
  )
}

function Strip(): React.JSX.Element {
  return (
    <DndContext>
      <div className="@container/tab-strip h-8 bg-card">
        <TabBar
          tabs={[]}
          activeTabId="working-tab"
          activeTabType="browser"
          worktreeId={WORKSPACE_ID}
          groupId="agent-drive-group"
          browserTabs={[
            browserTab('plain-tab', 'plain-page', 'https://example.com/', 'Example Domain'),
            browserTab('working-tab', 'working-page', 'https://booking.com/', 'Booking.com'),
            browserTab('held-tab', 'held-page', 'https://mail.google.com/', 'Gmail'),
            browserTab('done-tab', 'done-page', 'https://maps.google.com/', 'Google Maps')
          ]}
          expandedPaneByTabId={{}}
          showAgentLaunchItems={false}
          onActivate={noop}
          onClose={noop}
          onCloseOthers={noop}
          onCloseToRight={noop}
          onCloseToLeft={noop}
          onNewTerminalTab={noop}
          onNewBrowserTab={noop}
          onSetCustomTitle={noop}
          onSetTabColor={noop}
          onTogglePaneExpand={noop}
        />
      </div>
      <div className="mt-3 bg-card p-1">
        <NeedsTab />
      </div>
    </DndContext>
  )
}

/** Tabs: a plain page, then working, you took over, done; and needs you below. */
export const tabStates = defineFixture({
  width: 820,
  setup: seed,
  render: () => <Strip />
})

function Page({ pageId }: { pageId: string }): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }
    // Stands in for upstream's cursor layer: the glow and a cursor at rest.
    const layer = document.createElement('div')
    layer.className = 'browser-agent-cursor-layer'
    layer.toggleAttribute('data-agent-active', true)
    const cursor = document.createElement('div')
    cursor.className = 'browser-agent-cursor'
    cursor.style.transform = 'translate3d(220px, 130px, 0)'
    cursor.innerHTML =
      '<svg width="18" height="20" viewBox="0 0 22 24"><path d="M3 2l16 8-7 2-3 8z" fill="var(--foreground)" stroke="var(--background)" stroke-width="1.5"/></svg>'
    layer.appendChild(cursor)
    container.appendChild(layer)
    placeFleetAgentCursorName(cursor, { x: 220, y: 130 }, 1)
    return () => layer.remove()
  }, [])
  return (
    <div ref={containerRef} className="relative h-64 overflow-hidden rounded-md bg-white">
      <div className="space-y-3 p-6 pt-16">
        <div className="h-4 w-32 rounded bg-border" />
        <div className="h-8 rounded border border-border" />
        <div className="h-10 rounded border border-muted" />
      </div>
      <AgentDrivePageOverlay browserPageId={pageId} containerRef={containerRef} />
    </div>
  )
}

/** The page while an agent works: coloured glow, named cursor, pill and step log. */
export const pageWorking = defineFixture({
  width: 640,
  setup: seed,
  render: () => <Page pageId="working-page" />
})

/** The page after the person took the wheel. */
export const pageHeld = defineFixture({
  width: 640,
  setup: seed,
  render: () => <Page pageId="held-page" />
})
