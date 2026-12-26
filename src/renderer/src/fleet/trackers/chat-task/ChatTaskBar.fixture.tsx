import { defineFixture } from '../../../component-fixtures/component-fixture'
import type {
  FleetTaskSummary,
  TaskStatusCategory
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { ChatTaskBarRow, type ChatTaskBarActions } from './ChatTaskBarRow'
import { ChatTaskPicker } from './ChatTaskPicker'
import { ChatTaskCreateDialog, titleFromMessage } from './ChatTaskDialogs'

function task(
  key: string,
  title: string,
  category: TaskStatusCategory,
  labels: string[] = [],
  createdAt = '2026-12-20T10:00:00Z'
): FleetTaskSummary {
  const label = { todo: 'To do', doing: 'In progress', done: 'Done' }[category]
  return {
    ref: { adapter: 'local', sourceId: 'acme', id: key },
    key,
    title,
    status: { id: category, label, category },
    assignee: null,
    labels,
    priority: null,
    due: null,
    url: null,
    createdAt,
    updatedAt: createdAt,
    planning: {
      goalId: labels.includes('phase') ? 'g-1' : null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: [],
      blocked: false
    }
  }
}

const noop = (): void => undefined
const actions: ChatTaskBarActions = {
  open: noop,
  work: noop,
  unlink: noop,
  review: noop,
  finish: noop,
  followUp: noop
}

const PHASE = task('ACME-14', 'Billing plan phase 2: Invoice email', 'doing', ['phase'])
const TASKS = [
  PHASE,
  task('ACME-15', 'Billing plan phase 3: Refunds page', 'todo', ['phase'], '2026-12-21T10:00:00Z'),
  task('ACME-21', 'Fix the date picker on narrow screens', 'todo', [], '2026-12-24T10:00:00Z'),
  task(
    'ACME-19',
    'Send the receipt PDF as an attachment',
    'todo',
    ['follow-up'],
    '2026-12-23T10:00:00Z'
  ),
  task('ACME-18', 'Decide: which payment provider', 'todo', ['decision'])
]

const client = {
  scope: async () => ({ tasks: TASKS, goals: [], projects: [] })
} as unknown as FleetTrackersClient

const frame = (children: React.ReactNode) => (
  <div className="flex flex-col bg-background">
    {children}
    <div className="h-16 px-3 pt-2 text-[12px] text-muted-foreground">…</div>
  </div>
)

export const withTask = defineFixture({
  width: 640,
  render: () =>
    frame(
      <ChatTaskBarRow
        bar={{ task: PHASE, phase: { n: 2, of: 4 } }}
        canPick
        actions={actions}
        flash={null}
      />
    )
})

export const madeFollowUp = defineFixture({
  width: 640,
  render: () =>
    frame(
      <ChatTaskBarRow
        bar={{ task: PHASE, phase: { n: 2, of: 4 } }}
        canPick
        actions={actions}
        flash={{ task: TASKS[3], open: noop }}
      />
    )
})

export const noTask = defineFixture({
  width: 640,
  render: () => frame(<ChatTaskBarRow bar={null} canPick actions={actions} flash={null} />)
})

export const picker = defineFixture({
  width: 460,
  render: () => (
    <div className="rounded-lg border border-border bg-popover">
      <ChatTaskPicker
        client={client}
        projectId="acme"
        currentKey="ACME-14"
        placeholder="Work on a task…"
        onPick={noop}
        onNew={noop}
        onClose={noop}
      />
    </div>
  ),
  interact: () => new Promise((resolve) => setTimeout(resolve, 150))
})

const MESSAGE =
  'The refund page should also show partial refunds.\nToday it only lists full refunds, so support cannot see what was paid back.'

export const makeTask = defineFixture({
  width: 640,
  render: () => (
    <ChatTaskCreateDialog
      initial={{ title: titleFromMessage(MESSAGE), body: MESSAGE, start: false }}
      from={PHASE}
      onCreate={async () => undefined}
      onClose={noop}
    />
  )
})
