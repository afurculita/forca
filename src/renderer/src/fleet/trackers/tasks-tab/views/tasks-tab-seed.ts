// Forca fork: made-up tasks, plans and chats for the Now and Tasks fixtures; no real data.
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import type {
  FleetTaskSummary,
  TaskStatus
} from '../../../../../../shared/fleet/trackers/tracker-types'

export const SEED_PROJECT = 'demo-project'

const STATUS: Record<string, TaskStatus> = {
  backlog: { id: 'backlog', label: 'Backlog', category: 'todo' },
  todo: { id: 'todo', label: 'To do', category: 'todo' },
  doing: { id: 'doing', label: 'In progress', category: 'doing' },
  review: { id: 'review', label: 'In review', category: 'doing' },
  done: { id: 'done', label: 'Done', category: 'done' }
}

const MIN = 60_000
const ago = (now: number, minutes: number) => new Date(now - minutes * MIN).toISOString()
const CLAUDE: TaskActor = { type: 'agent', agent: 'claude' }

function goal(id: string, name: string, extra: Partial<FleetGoal> = {}): FleetGoal {
  return {
    id,
    name,
    description: `Plan: fleet/plans/${id}.md`,
    color: null,
    targetDate: null,
    done: false,
    approval: 'approved',
    planChat: null,
    sentBack: null,
    kind: 'plan',
    projectId: SEED_PROJECT,
    featureId: null,
    log: [],
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    ...extra
  }
}

type TaskSeed = {
  n: number
  title: string
  status: keyof typeof STATUS
  labels?: string[]
  goal?: string
  chats?: string[]
  minutes: number
  waitsOn?: number
  from?: number
  extra?: Partial<FleetTaskSummary>
}

function task(seed: TaskSeed, now: number): FleetTaskSummary {
  const at = ago(now, seed.minutes)
  const ref = (n: number) => ({ adapter: 'local' as const, sourceId: SEED_PROJECT, id: String(n) })
  return {
    ref: ref(seed.n),
    key: `DEMO-${seed.n}`,
    title: seed.title,
    status: STATUS[seed.status],
    assignee: null,
    labels: seed.labels ?? [],
    priority: null,
    due: null,
    url: null,
    createdAt: at,
    updatedAt: at,
    doneAt: seed.status === 'done' ? at : null,
    planning: {
      goalId: seed.goal ?? null,
      blockedReason: null,
      waitsOn: seed.waitsOn
        ? [{ ref: ref(seed.waitsOn), key: `DEMO-${seed.waitsOn}`, title: null, done: false }]
        : [],
      cameFrom: seed.from
        ? { ref: ref(seed.from), key: `DEMO-${seed.from}`, title: null, done: false }
        : null,
      chats: seed.chats ?? [],
      blocked: seed.waitsOn !== undefined
    },
    history: [{ kind: 'created', at, actor: CLAUDE }],
    ...seed.extra
  }
}

export function seedGoals(): FleetGoal[] {
  return [
    goal('f-planning', 'Planning', { kind: 'feature' }),
    goal('f-chats', 'Chats and rooms', { kind: 'feature' }),
    goal('board', 'Board redesign', { featureId: 'f-planning', order: 1 }),
    goal('screens', 'Simple screens', { featureId: 'f-chats', order: 2 }),
    goal('ideas', 'Ideas list', { order: 3 }),
    goal('rooms', 'Many chats per room', {
      approval: 'draft',
      planChat: 'chat-plan',
      featureId: 'f-chats',
      createdAt: '2026-12-25T15:00:00.000Z'
    })
  ]
}

export function seedTasks(now = Date.now()): FleetTaskSummary[] {
  const seeds: TaskSeed[] = [
    {
      n: 11,
      title: 'Board redesign phase 1: data model',
      status: 'done',
      labels: ['phase'],
      goal: 'board',
      minutes: 3000
    },
    {
      n: 12,
      title: 'Board redesign phase 2: board in the workspace',
      status: 'doing',
      labels: ['phase'],
      goal: 'board',
      chats: ['chat-a'],
      minutes: 20
    },
    {
      n: 13,
      title: 'Board redesign phase 3: today view',
      status: 'todo',
      labels: ['phase'],
      goal: 'board',
      minutes: 900,
      waitsOn: 12
    },
    {
      n: 14,
      title: 'Decide: where should a plan log show?',
      status: 'todo',
      labels: ['decision'],
      goal: 'board',
      chats: ['chat-a'],
      minutes: 12,
      extra: {
        decision: {
          options: ["In the plan page's right column", 'Under each phase', 'Both'],
          recommended: 0
        }
      }
    },
    {
      n: 15,
      title: 'Comment times read as raw text',
      status: 'todo',
      labels: ['follow-up'],
      goal: 'board',
      minutes: 300,
      from: 11
    },
    {
      n: 21,
      title: 'Simple screens phase 6: tidy the sidebar',
      status: 'done',
      labels: ['phase'],
      goal: 'screens',
      minutes: 5000
    },
    {
      n: 22,
      title: 'Simple screens phase 7: drop the old room map',
      status: 'review',
      labels: ['phase'],
      goal: 'screens',
      minutes: 1500
    },
    {
      n: 23,
      title: 'Simple screens phase 8: final pass',
      status: 'todo',
      labels: ['phase'],
      goal: 'screens',
      minutes: 1400,
      waitsOn: 22
    },
    {
      n: 24,
      title: 'Verify: two rooms side by side keep their sizes',
      status: 'todo',
      labels: ['verify'],
      goal: 'screens',
      minutes: 2900,
      from: 22,
      extra: {
        check: {
          steps: ['Open two rooms side by side', 'Drag the divider', 'Close and reopen the window']
        }
      }
    },
    {
      n: 25,
      title: 'Room "+ New terminal" no longer shows the new terminal',
      status: 'todo',
      labels: ['follow-up'],
      goal: 'screens',
      minutes: 200,
      from: 22
    },
    { n: 31, title: 'Try a weekly digest', status: 'backlog', goal: 'ideas', minutes: 9000 },
    { n: 32, title: 'Group chats by topic', status: 'backlog', goal: 'ideas', minutes: 9100 },
    { n: 33, title: 'Dark mode for exports', status: 'backlog', goal: 'ideas', minutes: 9200 },
    {
      n: 41,
      title: 'Rooms phase 1: one chat list per room',
      status: 'todo',
      labels: ['phase'],
      goal: 'rooms',
      minutes: 1300
    },
    {
      n: 42,
      title: 'Rooms phase 2: move chats between rooms',
      status: 'todo',
      labels: ['phase'],
      goal: 'rooms',
      minutes: 1300
    },
    {
      n: 43,
      title: 'Decide: can a chat sit in two rooms?',
      status: 'todo',
      labels: ['decision'],
      goal: 'rooms',
      minutes: 1300
    },
    {
      n: 51,
      title: 'Push the fork commits once the machine is quiet',
      status: 'doing',
      chats: ['chat-b'],
      minutes: 130
    },
    { n: 52, title: 'Streaming sites open in their own tab', status: 'review', minutes: 2900 },
    { n: 53, title: 'Every chat and room has a link', status: 'review', minutes: 4300 },
    { n: 54, title: 'Call notes review screen', status: 'review', minutes: 4400 },
    { n: 55, title: 'Fix the flaky upload test', status: 'todo', minutes: 600 },
    { n: 56, title: 'Release notes for December', status: 'done', minutes: 2000 },
    { n: 57, title: 'Rename the settings section', status: 'backlog', minutes: 9500 }
  ]
  return seeds.map((seed) => task(seed, now))
}

export function seedChats(now = Date.now()): Map<string, ChatFacts> {
  const chat = (sessionId: string, facts: Partial<ChatFacts>): ChatFacts => ({
    sessionId,
    found: true,
    title: null,
    agent: 'claude',
    startedAt: null,
    lastActiveAt: null,
    activeMs: null,
    state: 'idle',
    waitingFor: null,
    open: true,
    recapLine: null,
    recapAt: null,
    ...facts
  })
  return new Map([
    [
      'chat-a',
      chat('chat-a', {
        title: 'Board in the workspace',
        state: 'working',
        startedAt: ago(now, 23),
        recapLine: 'Taking fixture screenshots of the board'
      })
    ],
    [
      'chat-b',
      chat('chat-b', {
        title: 'Push fork commits',
        agent: 'codex',
        state: 'waiting',
        startedAt: ago(now, 130),
        waitingFor: 'machine load is high; the push waits for it to drop'
      })
    ],
    ['chat-plan', chat('chat-plan', { title: 'Room-only chats', state: 'idle' })]
  ])
}

export const SEED_COMMITS: ReadonlyMap<string, number> = new Map([
  ['DEMO-12', 3],
  ['DEMO-22', 5],
  ['DEMO-51', 2],
  ['DEMO-52', 6],
  ['DEMO-53', 4],
  ['DEMO-54', 9]
])

export const SEED_PULL_REQUESTS: ReadonlyMap<string, number> = new Map([
  ['forca-task:///local/demo-project/53', 71]
])
