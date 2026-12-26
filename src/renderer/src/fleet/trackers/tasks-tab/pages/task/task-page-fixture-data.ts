// Forca fork (FOR-545): made-up tasks, chats and commits for the task page fixtures.
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type {
  TaskCommit,
  TaskCommits
} from '../../../../../../../shared/fleet/trackers/task-commits'
import type { TaskEvent } from '../../../../../../../shared/fleet/trackers/task-history'
import type {
  FleetTask,
  TaskComment,
  TaskPlanning,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'

// Seeded, made-up project data: times are today so they read as clock times.
export const at = (hour: number, minute: number) => {
  const day = new Date()
  day.setHours(hour, minute, 0, 0)
  return day.toISOString()
}

export const STATUSES: TaskStatus[] = [
  { id: 'backlog', label: 'Backlog', category: 'todo' },
  { id: 'todo', label: 'To do', category: 'todo' },
  { id: 'doing', label: 'In progress', category: 'doing' },
  { id: 'review', label: 'In review', category: 'doing' },
  { id: 'done', label: 'Done', category: 'done' }
]
const status = (id: string) => STATUSES.find((s) => s.id === id) ?? null

const goal = (id: string, name: string, kind: FleetGoal['kind'], featureId: string | null) => ({
  id,
  name,
  description: '',
  color: null,
  targetDate: null,
  done: false,
  approval: 'approved' as const,
  planChat: null,
  sentBack: null,
  kind,
  projectId: 'demo',
  featureId,
  log: [],
  createdAt: at(8, 0),
  updatedAt: at(8, 0)
})
const GOALS: FleetGoal[] = [
  goal('f-sync', 'Sync & storage', 'feature', null),
  goal('g-offline', 'Offline sync', 'plan', 'f-sync')
]

type TaskSeed = Omit<Partial<FleetTask>, 'planning'> &
  Pick<FleetTask, 'key' | 'title'> & { planning?: Partial<TaskPlanning> }

const ref = (key: string) => ({ adapter: 'local' as const, sourceId: 'demo', id: key })

function task(seed: TaskSeed): FleetTask {
  return {
    ref: ref(seed.key),
    descriptionMarkdown: '',
    status: status('todo'),
    assignee: null,
    labels: [],
    priority: null,
    due: null,
    url: null,
    createdAt: at(9, 2),
    updatedAt: at(9, 2),
    ...seed,
    planning: {
      goalId: null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: [],
      blocked: false,
      ...seed.planning
    }
  }
}

const inPlan = { goalId: 'g-offline' }
const from = (key: string, title: string) => ({
  cameFrom: { ref: ref(key), key, title, done: false }
})

const claude = (sessionId?: string) =>
  ({ type: 'agent', agent: 'claude', ...(sessionId ? { sessionId } : {}) }) as const
const codex = { type: 'agent', agent: 'codex' } as const
const you = { type: 'person' } as const

const HANDOFF =
  'Shipped: Edits made offline wait in a queue and save once the connection is back. Left: The queue is not shown to the person yet. Watch: A queued edit older than a week is dropped.'

const phase1History: TaskEvent[] = [
  { kind: 'created', at: at(9, 2), actor: claude() },
  { kind: 'started', at: at(9, 20), actor: you, from: 'todo', to: 'doing' },
  { kind: 'chat-linked', at: at(9, 21), actor: claude('s-1'), sessionId: 's-1' },
  {
    kind: 'follow-up',
    at: at(9, 34),
    actor: claude('s-1'),
    child: 'DEMO-24',
    title: 'Keep the queue in memory or on disk?'
  },
  {
    kind: 'follow-up',
    at: at(10, 30),
    actor: claude('s-1'),
    child: 'DEMO-25',
    title: 'Conflict banner text is cut off'
  },
  { kind: 'chat-linked', at: at(11, 30), actor: codex, sessionId: 's-2' },
  { kind: 'finished', at: at(12, 10), actor: codex, handoff: HANDOFF },
  { kind: 'status', at: at(12, 10), actor: codex, from: 'doing', to: 'done' }
]

export const phase1 = task({
  key: 'DEMO-21',
  title: 'Offline sync phase 1: Save edits while offline',
  labels: ['phase'],
  status: status('done'),
  doneAt: at(12, 10),
  descriptionMarkdown:
    'Edits made without a connection go into a queue.\n\n- Each edit keeps its time.\n- The queue saves in order once the connection is back.\n- A conflict shows a banner.',
  planning: { ...inPlan, chats: ['s-2', 's-1'] },
  history: phase1History
})

export const phase2 = task({
  key: 'DEMO-22',
  title: 'Offline sync phase 2: Show the queue',
  labels: ['phase'],
  status: status('doing'),
  createdAt: at(9, 3),
  planning: {
    ...inPlan,
    chats: ['s-3'],
    waitsOn: [
      { ref: ref('DEMO-21'), key: 'DEMO-21', title: 'Save edits while offline', done: true }
    ]
  },
  history: [
    { kind: 'created', at: at(9, 3), actor: claude() },
    { kind: 'started', at: at(12, 20), actor: you, from: 'todo', to: 'doing' },
    { kind: 'chat-linked', at: at(12, 21), actor: claude('s-3'), sessionId: 's-3' }
  ]
})

const phase3 = task({
  key: 'DEMO-23',
  title: 'Offline sync phase 3: Resolve conflicts',
  labels: ['phase'],
  createdAt: at(9, 4),
  planning: inPlan
})

const decisionDone = task({
  key: 'DEMO-24',
  title: 'Keep the queue in memory or on disk?',
  labels: ['decision'],
  status: status('done'),
  createdAt: at(9, 34),
  planning: from('DEMO-21', 'Save edits while offline'),
  decision: {
    options: ['In memory', 'On disk'],
    recommended: 1,
    answer: { option: 1, text: '(2) On disk', at: at(9, 41), actor: you }
  }
})

const followUp = task({
  key: 'DEMO-25',
  title: 'Conflict banner text is cut off',
  labels: ['follow-up'],
  createdAt: at(10, 30),
  planning: from('DEMO-21', 'Save edits while offline')
})

export const openDecision = task({
  key: 'DEMO-26',
  title: 'How long should queued edits wait?',
  labels: ['decision'],
  createdAt: at(12, 40),
  descriptionMarkdown:
    'A queued edit can wait forever, or be dropped after a while so old edits do not overwrite newer ones.',
  planning: {
    ...inPlan,
    ...from('DEMO-22', 'Show the queue'),
    chats: ['s-3']
  },
  decision: { options: ['One day', 'One week', 'Until saved'], recommended: 1 },
  history: [
    { kind: 'created', at: at(12, 40), actor: claude('s-3') },
    { kind: 'asked', at: at(12, 40), actor: claude('s-3') }
  ]
})

export const check = task({
  key: 'DEMO-27',
  title: 'Check queued edits save after reconnecting',
  labels: ['verify'],
  createdAt: at(12, 15),
  planning: from('DEMO-21', 'Save edits while offline'),
  check: {
    steps: [
      'Turn off the network.',
      'Edit two notes.',
      'Turn the network back on.',
      'Both edits show on the other device within a minute.'
    ]
  },
  history: [{ kind: 'created', at: at(12, 15), actor: codex }]
})

export const SCOPE = {
  goals: GOALS,
  tasks: [phase1, phase2, phase3, decisionDone, followUp, openDecision, check]
}

export const commit = (
  short: string,
  subject: string,
  date: string,
  added: number,
  removed: number
): TaskCommit => ({
  hash: `${short}0000000000000000000000000000000`,
  shortHash: short,
  subject,
  author: 'Dev',
  date,
  branch: null,
  added,
  removed
})

export const commits = (list: TaskCommit[]): TaskCommits => ({
  head: 'main',
  commits: list,
  added: list.reduce((sum, c) => sum + c.added, 0),
  removed: list.reduce((sum, c) => sum + c.removed, 0),
  note: null
})

export const PHASE1_COMMITS = commits([
  commit('a91c2e0', 'feat(sync): queue edits made offline', at(10, 12), 402, 31),
  commit('7b3f118', 'feat(sync): save the queue in order on reconnect', at(10, 18), 96, 12),
  commit('c40d9a2', 'fix(sync): read queues saved by older builds', at(11, 40), 58, 29),
  commit('e18b7f5', 'test(sync): a reconnect saves every queued edit', at(11, 52), 56, 16)
])

const chat = (seed: Partial<ChatFacts> & Pick<ChatFacts, 'sessionId'>): ChatFacts => ({
  found: true,
  title: null,
  agent: 'claude',
  startedAt: null,
  lastActiveAt: null,
  activeMs: null,
  state: 'stopped',
  waitingFor: null,
  open: false,
  recapLine: null,
  recapAt: null,
  ...seed
})

export const PHASE1_CHATS = [
  chat({
    sessionId: 's-1',
    title: 'Offline edit queue',
    startedAt: at(9, 21),
    lastActiveAt: at(10, 26),
    recapLine: 'Added the edit queue, saved it on reconnect, asked where to keep it.'
  }),
  chat({
    sessionId: 's-2',
    title: 'Review offline queue',
    agent: 'codex',
    startedAt: at(11, 30),
    lastActiveAt: at(12, 5),
    recapLine: 'Reviewed the change, fixed reading old queues, 2 commits.'
  })
]

export const LIVE_CHAT = chat({
  sessionId: 's-3',
  title: 'Queue list in the sidebar',
  startedAt: at(12, 21),
  lastActiveAt: at(12, 58),
  state: 'working',
  open: true,
  recapLine: 'Drawing the queued edits as rows under the sync status.'
})

export const COMMENTS: TaskComment[] = [
  {
    id: 'c1',
    author: 'You',
    actor: you,
    createdAt: at(10, 50),
    bodyMarkdown: 'The banner should name the device that wrote the newer edit.'
  }
]
