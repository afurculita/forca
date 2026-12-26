import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import { fleetTrackersClient } from '../../../fleet-trackers-client'
import { seededGoal, seededPhases, seededTask } from '../../views/roadmap/roadmap-fixture-data'
import { PlanPageView, type PlanPageActions } from './PlanPageView'
import type { PlanFacts } from './plan-model'

const NOW = new Date('2026-12-26T15:00:00')
const client = fleetTrackersClient({ kind: 'local' })
const feature = seededGoal('f-tasks', 'Tasks & planning', { kind: 'feature' })
const noop = () => undefined
const actions: PlanPageActions = {
  onRoadmap: noop,
  onOpenFeature: noop,
  onOpenTask: noop,
  onStart: noop,
  onOpenChat: noop,
  onMove: noop,
  onDeleted: noop
}
const files = {
  plan: 'fleet/plans/demo-redesign.md',
  mockups: 'fleet/plans/demo-redesign-mockups/index.html',
  open: noop
}

function chat(sessionId: string, extra: Partial<ChatFacts>): ChatFacts {
  return {
    sessionId,
    found: true,
    title: null,
    agent: 'claude',
    startedAt: '2026-12-26T09:00:00.000Z',
    lastActiveAt: null,
    activeMs: null,
    state: 'stopped',
    waitingFor: null,
    open: false,
    recapLine: null,
    recapAt: null,
    ...extra
  }
}

function commits(count: number): TaskCommits {
  return {
    head: 'main',
    added: 0,
    removed: 0,
    note: null,
    commits: Array.from({ length: count }, (_, index) => ({
      hash: `${index}`.padStart(40, 'a'),
      shortHash: `aaaa${index}`,
      subject: `feat: step ${index + 1}`,
      author: 'Demo',
      date: '2026-12-26T10:00:00.000Z',
      branch: null,
      added: 10,
      removed: 2
    }))
  }
}

function runningPlan() {
  const goal = seededGoal('p-redesign', 'Tasks redesign', {
    featureId: feature.id,
    planChat: 'c0',
    description: 'Plan: fleet/plans/demo-redesign.md',
    log: [
      { id: 'l1', author: 'Claude', body: 'Drafted by Claude', createdAt: '2026-12-26T10:30:00' },
      { id: 'l2', author: 'You', body: 'Approved by you', createdAt: '2026-12-26T11:02:00' },
      {
        id: 'l3',
        author: 'Claude',
        body: 'Phase 1 done; history format fixed',
        createdAt: '2026-12-26T12:10:00'
      }
    ]
  })
  const phases = seededPhases(goal, [
    ['Record what happens', 'done'],
    ['Tasks tab in the workspace', 'doing'],
    ['Now tab', 'todo'],
    ['Task page with its story', 'todo'],
    ['Plan page and Roadmap', 'todo'],
    ['Decisions and Activity', 'todo']
  ])
  const [first, second] = phases
  first.doneAt = '2026-12-26T12:00:00'
  first.planning = first.planning && { ...first.planning, chats: ['c2', 'c1'] }
  first.history = [
    {
      kind: 'finished',
      at: '2026-12-26T12:00:00',
      actor: { type: 'agent', agent: 'claude' },
      handoff:
        'Shipped: Every status move, start, finish, ask and answer is now saved on the task, with who did it. Left: Old tasks have no history before today. Watch: Task files grow; history keeps the last 200 entries.'
    }
  ]
  second.planning = second.planning && { ...second.planning, chats: ['c3'] }
  const tasks = [
    ...phases,
    seededTask(goal.id, 'Where should a plan log show?', 'todo', { labels: ['decision'] }),
    seededTask(goal.id, 'Roadmap layout?', 'done', {
      labels: ['decision'],
      cameFrom: first,
      doneAt: '2026-12-26T11:40:00',
      decision: {
        options: ['A board', 'B list'],
        answer: { option: 0, text: 'A board', at: '2026-12-26T11:40:00', actor: { type: 'person' } }
      }
    }),
    seededTask(goal.id, 'Old tasks still open after the change', 'todo', {
      labels: ['verify'],
      check: { steps: ['Open an old task'] }
    }),
    seededTask(goal.id, 'Comment times read as raw text', 'todo', {
      labels: ['follow-up'],
      cameFrom: first
    })
  ]
  const facts: PlanFacts = {
    chats: new Map([
      ['c0', chat('c0', { title: 'Tasks design' })],
      ['c1', chat('c1', { activeMs: 60 * 60_000 })],
      ['c2', chat('c2', { activeMs: 40 * 60_000 })],
      [
        'c3',
        chat('c3', {
          title: 'Project page build',
          state: 'working',
          open: true,
          activeMs: 23 * 60_000,
          recapLine: 'Moving the List and Board filters into the project page'
        })
      ]
    ]),
    commits: new Map([
      [first.ref.id, commits(4)],
      [second.ref.id, commits(2)]
    ]),
    handoffs: new Map()
  }
  return { goal, tasks, facts }
}

function draftPlan() {
  const goal = seededGoal('p-rooms', 'Many chats per room', {
    featureId: feature.id,
    approval: 'draft',
    description: 'Plan: fleet/plans/demo-rooms.md'
  })
  const tasks = [
    ...seededPhases(goal, [
      ['Model', 'todo'],
      ['Switcher', 'todo'],
      ['Handoff', 'todo']
    ]),
    seededTask(goal.id, 'One composer or one per chat?', 'todo', { labels: ['decision'] }),
    seededTask(goal.id, 'Where does the switcher sit?', 'todo', { labels: ['decision'] })
  ]
  const facts: PlanFacts = { chats: new Map(), commits: new Map(), handoffs: new Map() }
  return { goal, tasks, facts }
}

const RUNNING = runningPlan()
const DRAFT = draftPlan()

function Frame({ plan, narrow }: { plan: ReturnType<typeof runningPlan>; narrow: boolean }) {
  return (
    <div className="bg-background text-foreground">
      <PlanPageView
        client={client}
        goal={plan.goal}
        feature={feature}
        tasks={plan.tasks}
        facts={plan.facts}
        files={
          plan === DRAFT ? { ...files, plan: 'fleet/plans/demo-rooms.md', mockups: null } : files
        }
        narrow={narrow}
        now={NOW}
        actions={actions}
      />
    </div>
  )
}

export const running = defineFixture({
  width: 1000,
  render: () => <Frame plan={RUNNING} narrow={false} />
})

export const narrow = defineFixture({
  width: 560,
  render: () => <Frame plan={RUNNING} narrow />
})

export const draft = defineFixture({
  width: 1000,
  render: () => <Frame plan={DRAFT} narrow={false} />
})
