import { defineFixture } from '../../../component-fixtures/component-fixture'
import { fixtureCos } from '../../../component-fixtures/fixture-bot-panel'
import { stubBots } from '../../../component-fixtures/fixture-bots'
import { BotItemBody } from '../../../components/bots/items/BotItemView'
import { mascotAvatar } from '../../../../../shared/bot-avatar'
import { makeTestBotItem } from '../../../../../shared/bots/items/bot-item.test-fixture'
import type { FleetTask, TaskStatus } from '../../../../../shared/fleet/trackers/tracker-types'
import { AssignToBotMenu } from './AssignToBotMenu'
import { BotTasksSection } from './BotTasksSection'

const now = Date.now()
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
const STATUS: Record<'doing' | 'todo' | 'done', TaskStatus> = {
  doing: { id: 'doing', label: 'In progress', category: 'doing' },
  todo: { id: 'todo', label: 'To do', category: 'todo' },
  done: { id: 'done', label: 'Done', category: 'done' }
}

function task(
  id: number,
  title: string,
  status: keyof typeof STATUS,
  minutes: number,
  labels: string[] = []
): FleetTask {
  return {
    ref: { adapter: 'local', sourceId: 'repo-forca', id: String(id) },
    key: `FOR-${id}`,
    title,
    descriptionMarkdown: '',
    status: STATUS[status],
    assignee: null,
    labels,
    priority: null,
    due: null,
    url: null,
    createdAt: ago(minutes + 60),
    updatedAt: ago(minutes),
    planning: {
      goalId: null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: ['chat-cos'],
      blocked: false
    }
  }
}

const TASKS = [
  task(551, 'Retry the nightly import when the export is late', 'doing', 12),
  task(548, 'Draft the weekly changelog from merged PRs', 'doing', 95),
  task(553, 'Keep or drop the old CSV export?', 'todo', 30, ['decision']),
  task(546, 'Check the import on a fresh account', 'todo', 240, ['verify']),
  task(540, 'Tag stale issues in the backlog', 'done', 60 * 26)
]

const scout = {
  ...fixtureCos,
  id: 'bot-scout',
  name: 'Scout',
  folder: 'scout',
  folderWorkspaceId: 'fw-scout',
  agent: 'codex' as const,
  avatar: mascotAvatar('B1'),
  chatSessionId: 'chat-scout'
}
const archivist = {
  ...fixtureCos,
  id: 'bot-archivist',
  name: 'Archivist',
  folder: 'archivist',
  folderWorkspaceId: 'fw-archivist',
  avatar: mascotAvatar('E1'),
  paused: true,
  chatSessionId: 'chat-archivist'
}

function openMenu(frame: HTMLElement, selector: string): Promise<void> {
  frame.querySelector<HTMLButtonElement>(selector)?.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerType: 'mouse'
    })
  )
  return new Promise((resolve) => setTimeout(resolve, 200))
}

// The bot home's Tasks section: what its chats are linked to, by who acts next.
export const tasksSection = defineFixture({
  width: 340,
  setup: () => stubBots([fixtureCos], undefined, { results: { 'fleetTrackers.botTasks': TASKS } }),
  render: () => (
    <div className="flex flex-col bg-sidebar py-3 pr-2 pl-3.5">
      <BotTasksSection bot={fixtureCos} />
    </div>
  )
})

// Assign to bot, open: your bots, a paused one greyed.
export const assignMenu = defineFixture({
  width: 420,
  setup: () => stubBots([fixtureCos, scout, archivist]),
  render: () => (
    <div className="flex h-[200px] justify-end bg-background p-4">
      <AssignToBotMenu task={TASKS[0]} />
    </div>
  ),
  interact: (frame) => openMenu(frame, 'button')
})

const baseView = {
  eventsRead: true,
  refreshed: true,
  hasEarlier: false,
  failed: false,
  deleted: false,
  loadEarlier: () => {},
  retry: () => {}
}

const movedItem = makeTestBotItem(318, {
  title: 'Retry the nightly import when the export is late',
  description: 'The export lands after 02:00 some nights; the import should wait and retry.',
  owner: { botId: fixtureCos.id, name: fixtureCos.name },
  status: 'done',
  links: [
    { kind: 'url', ref: 'forca-task:///local/repo-forca/551' },
    { kind: 'file', ref: 'notes/import-timing.md' }
  ],
  createdAt: now - 3 * 60 * 60_000,
  updatedAt: now - 12 * 60_000,
  lastActivityAt: now - 12 * 60_000,
  closedAt: now - 12 * 60_000
})

// An item moved to Tasks: the task's chip leads its links and opens it in the Tasks tab.
export const itemWithTask = defineFixture({
  width: 360,
  setup: () => stubBots([fixtureCos], undefined, { results: { 'fleetTrackers.get': TASKS[0] } }),
  render: () => (
    <div className="flex h-[420px] flex-col bg-sidebar">
      <BotItemBody
        bot={fixtureCos}
        item={movedItem}
        view={{ ...baseView, item: movedItem, events: [] }}
      />
    </div>
  )
})

const openItem = makeTestBotItem(319, {
  title: 'Write the import retry runbook',
  description: 'Steps for when the nightly import misses its window.',
  owner: { botId: fixtureCos.id, name: fixtureCos.name },
  status: 'planned',
  createdAt: now - 40 * 60_000,
  updatedAt: now - 40 * 60_000,
  lastActivityAt: now - 40 * 60_000
})

// Move to Tasks, open on an item that links no task yet: pick the project it goes to.
export const moveToTasks = defineFixture({
  width: 360,
  setup: () =>
    stubBots([fixtureCos], undefined, {
      results: {
        'fleetTrackers.sources': [
          { id: 'repo-forca', label: 'forca', group: 'In the project' },
          { id: 'repo-site', label: 'marketing-site', group: 'On this computer' }
        ]
      }
    }),
  render: () => (
    <div className="flex h-[360px] flex-col bg-sidebar">
      <BotItemBody
        bot={fixtureCos}
        item={openItem}
        view={{ ...baseView, item: openItem, events: [] }}
      />
    </div>
  ),
  interact: async (frame) => {
    const button = [...frame.querySelectorAll<HTMLButtonElement>('button')].find((each) =>
      each.textContent?.includes('Move to Tasks')
    )
    if (button) {
      button.setAttribute('data-move-to-tasks', '')
    }
    await openMenu(frame, 'button[data-move-to-tasks]')
  }
})
