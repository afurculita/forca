// Forca fork (FOR-547): made-up tasks, chats and history for the Decisions and Activity fixtures.
import type { ActivityDay } from '../../../../../../shared/fleet/trackers/activity-types'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { MemoryDecision } from '../../../../../../shared/fleet/trackers/decision-log-types'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { TaskDecision } from '../../../../../../shared/fleet/trackers/task-history'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'

export const FIXTURE_NOW = new Date(2026, 11, 26, 13, 30)

const at = (day: number, hour: number, minute: number): string =>
  new Date(2026, 11, day, hour, minute).toISOString()

function goal(id: string, name: string): FleetGoal {
  return {
    id,
    name,
    description: '',
    color: null,
    targetDate: null,
    done: false,
    approval: 'approved',
    planChat: null,
    sentBack: null,
    kind: 'plan',
    projectId: 'acme',
    featureId: null,
    log: [],
    createdAt: at(20, 9, 0),
    updatedAt: at(20, 9, 0)
  }
}

export const FIXTURE_GOALS = [
  goal('g-search', 'Search sync'),
  goal('g-export', 'CSV export'),
  goal('g-onboard', 'Onboarding tour')
]

function task(
  key: string,
  title: string,
  options: {
    labels?: string[]
    goalId?: string
    open?: boolean
    created?: string
    decision?: TaskDecision
    chat?: string
  } = {}
): FleetTaskSummary {
  const open = options.open ?? true
  return {
    ref: { adapter: 'local', sourceId: 'acme', id: key },
    key,
    title,
    status: open
      ? { id: 'todo', label: 'To do', category: 'todo' }
      : { id: 'done', label: 'Done', category: 'done' },
    assignee: null,
    labels: options.labels ?? [],
    priority: null,
    due: null,
    url: null,
    createdAt: options.created ?? at(24, 9, 0),
    updatedAt: options.created ?? at(24, 9, 0),
    planning: {
      goalId: options.goalId ?? null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: options.chat ? [options.chat] : [],
      blocked: false
    },
    ...(options.decision ? { decision: options.decision } : {})
  }
}

export const FIXTURE_TASKS: FleetTaskSummary[] = [
  task('ACM-31', 'Decide: Where does the export button live?', {
    labels: ['decision'],
    goalId: 'g-export',
    created: at(26, 11, 4),
    chat: 's-export',
    decision: {
      options: ['In the table toolbar, next to Filter', 'In the row menu only', 'Both'],
      recommended: 0
    }
  }),
  task('ACM-29', 'Decide: Does the tour start on first launch?', {
    labels: ['decision'],
    goalId: 'g-onboard',
    created: at(26, 9, 40),
    chat: 's-tour',
    decision: { options: ['Yes, once', 'Only from the Help menu'] }
  }),
  task('ACM-22', 'Decide: How does a stale index tell you?', {
    labels: ['decision'],
    goalId: 'g-search',
    open: false,
    chat: 's-search',
    decision: {
      options: ['A banner over the results', 'A small dot on the search box'],
      answer: {
        option: 1,
        text: '(2) A small dot on the search box',
        at: at(25, 21, 4),
        actor: { type: 'person' }
      }
    }
  }),
  task('ACM-18', 'Decide: Keep the old CSV columns?', {
    labels: ['decision'],
    goalId: 'g-export',
    open: false,
    chat: 's-export',
    decision: {
      options: ['Keep them, add the new ones at the end', 'Replace them'],
      answer: {
        option: 0,
        text: '(1) Keep them, add the new ones at the end',
        at: at(23, 16, 12),
        actor: { type: 'person' }
      }
    }
  }),
  task('ACM-20', 'Search sync phase 3: background reindex', {
    labels: ['phase'],
    goalId: 'g-search',
    open: false
  }),
  task('ACM-24', 'Search sync phase 4: stale index dot', { labels: ['phase'], goalId: 'g-search' }),
  task('ACM-33', 'Export keeps the sort order of the table', {
    labels: ['follow-up'],
    goalId: 'g-export'
  }),
  task('ACM-26', 'Search finds a renamed file within a minute', {
    labels: ['verify'],
    goalId: 'g-search',
    open: false
  }),
  ...[
    'Tour step 1: welcome card',
    'Tour step 2: first project',
    'Tour step 3: invite',
    'Tour step 4: shortcuts'
  ].map((title, index) =>
    task(`ACM-${40 + index}`, title, { labels: ['phase'], goalId: 'g-onboard' })
  )
]

export const FIXTURE_MEMORY: MemoryDecision[] = [
  {
    text: 'The stale dot clears itself once the reindex catches up; no button to dismiss it',
    at: at(25, 18, 2),
    sessionId: 's-search',
    chatTitle: 'Search sync reindex',
    taskKey: 'ACM-24',
    taskRef: null,
    source: null
  },
  {
    text: 'CSV export writes UTF-8 with a byte order mark, so spreadsheet apps read accents right',
    at: at(23, 11, 30),
    sessionId: 's-export',
    chatTitle: 'CSV export plan',
    taskKey: 'ACM-18',
    taskRef: null,
    source: null
  },
  {
    text: 'Release notes stay in the repo, not in the app',
    at: at(22, 15, 0),
    sessionId: null,
    chatTitle: null,
    taskKey: null,
    taskRef: null,
    source: null
  }
]

function facts(sessionId: string, title: string, agent: string): ChatFacts {
  return {
    sessionId,
    found: true,
    title,
    agent,
    startedAt: null,
    lastActiveAt: null,
    activeMs: null,
    state: null,
    waitingFor: null,
    open: null,
    recapLine: null,
    recapAt: null
  }
}

export const FIXTURE_CHATS = new Map(
  [
    facts('s-export', 'CSV export plan', 'claude'),
    facts('s-tour', 'Onboarding tour draft', 'codex'),
    facts('s-search', 'Search sync reindex', 'claude')
  ].map((entry) => [entry.sessionId, entry])
)

const ref = (key: string) => ({ ref: { adapter: 'local' as const, sourceId: 'acme', id: key } })
const of = (key: string, title: string) => ({ ...ref(key), key, title })
const claude = { kind: 'agent', agent: 'claude', chatId: 's-search' }
const codex = { kind: 'agent', agent: 'codex', chatId: 's-tour' }
const you = { kind: 'person' }

export const FIXTURE_DAYS: ActivityDay[] = [
  {
    day: '2026-12-26',
    items: [
      {
        kind: 'task-event',
        at: at(26, 12, 58),
        task: of('ACM-20', 'Search sync phase 3: background reindex'),
        event: {
          at: at(26, 12, 58),
          kind: 'finished',
          actor: claude,
          detail: {
            handoff:
              'Shipped: the index rebuilds in the background after a rename. Left: very large folders still block for a moment. Watch: the first run after an update takes longer.'
          }
        }
      },
      ...[
        ['a1b2c3d4e5', 'feat(search): rebuild the index in the background', 214, 38],
        ['b2c3d4e5f6', 'fix(search): a renamed file keeps its old hits until rebuilt', 41, 12],
        ['c3d4e5f6a7', 'docs(search): how the reindex is scheduled', 0, 0]
      ].map(([hash, subject, added, removed], index) => ({
        kind: 'commit' as const,
        at: at(26, 12, 51 - index),
        hash: String(hash),
        shortHash: String(hash).slice(0, 7),
        subject: String(subject),
        author: 'Claude',
        added: Number(added),
        removed: Number(removed),
        taskKeys: ['ACM-20'],
        branch: 'main'
      })),
      {
        kind: 'task-event',
        at: at(26, 10, 12),
        task: of('ACM-31', 'Decide: Where does the export button live?'),
        event: {
          at: at(26, 10, 12),
          kind: 'follow-up',
          actor: claude,
          detail: { child: 'ACM-33', title: 'Export keeps the sort order of the table' }
        }
      },
      {
        kind: 'tidy',
        at: at(26, 7, 40),
        receipt: {
          id: 'r1',
          at: at(26, 7, 40),
          shown: true,
          undone: false,
          kind: 'task-reset',
          task: of('ACM-24', 'Search sync phase 4: stale index dot'),
          fromStatusId: 'doing'
        }
      }
    ]
  },
  {
    day: '2026-12-25',
    items: [
      {
        kind: 'task-event',
        at: at(25, 21, 4),
        task: of('ACM-22', 'Decide: How does a stale index tell you?'),
        event: {
          at: at(25, 21, 4),
          kind: 'answered',
          actor: you,
          detail: { option: 1, text: '(2) A small dot on the search box' }
        }
      },
      {
        kind: 'task-event',
        at: at(25, 18, 30),
        task: of('ACM-26', 'Search finds a renamed file within a minute'),
        event: {
          at: at(25, 18, 30),
          kind: 'check-result',
          actor: you,
          detail: { outcome: 'passed' }
        }
      },
      ...[40, 41, 42, 43].map((n, index) => ({
        kind: 'task-event' as const,
        at: at(25, 16, 2 - index),
        task: of(`ACM-${n}`, `Tour step ${index + 1}`),
        event: { at: at(25, 16, 2 - index), kind: 'created', actor: codex, detail: {} }
      }))
    ]
  }
]
