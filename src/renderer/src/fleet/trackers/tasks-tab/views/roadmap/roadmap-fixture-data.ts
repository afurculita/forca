// Forca fork (FOR-546): seeded, made-up plans for the Roadmap and plan page fixtures. Only fixtures
// import this file.
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import {
  byRoadmapOrder,
  roadmapPlan,
  type FleetRoadmap
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { TaskEvent } from '../../../../../../../shared/fleet/trackers/task-history'
import type {
  FleetTaskSummary,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'

type StatusKey = 'todo' | 'doing' | 'review' | 'done'

const STATUS: Record<StatusKey, TaskStatus> = {
  todo: { id: 'todo', label: 'To do', category: 'todo' },
  doing: { id: 'doing', label: 'In progress', category: 'doing' },
  review: { id: 'review', label: 'In review', category: 'doing' },
  done: { id: 'done', label: 'Done', category: 'done' }
}

const AT = '2026-12-20T09:00:00.000Z'
let seq = 400

export function seededGoal(id: string, name: string, extra: Partial<FleetGoal> = {}): FleetGoal {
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
    projectId: 'demo',
    featureId: null,
    log: [],
    createdAt: AT,
    updatedAt: AT,
    ...extra
  }
}

export function seededTask(
  goalId: string,
  title: string,
  status: StatusKey,
  extra: {
    labels?: string[]
    chats?: string[]
    waitsOn?: FleetTaskSummary
    cameFrom?: FleetTaskSummary
    doneAt?: string
    history?: TaskEvent[]
    decision?: FleetTaskSummary['decision']
    check?: FleetTaskSummary['check']
  } = {}
): FleetTaskSummary {
  seq += 1
  const id = `t${seq}`
  const link = (task: FleetTaskSummary) => ({
    ref: task.ref,
    key: task.key,
    title: task.title,
    done: task.status?.category === 'done'
  })
  const waitsOn = extra.waitsOn ? [link(extra.waitsOn)] : []
  return {
    ref: { adapter: 'local', sourceId: 'demo', id },
    key: `DEMO-${seq}`,
    title,
    status: STATUS[status],
    assignee: null,
    labels: extra.labels ?? [],
    priority: null,
    due: null,
    url: null,
    createdAt: AT,
    updatedAt: extra.doneAt ?? AT,
    doneAt: extra.doneAt ?? null,
    planning: {
      goalId,
      blockedReason: null,
      waitsOn,
      cameFrom: extra.cameFrom ? link(extra.cameFrom) : null,
      chats: extra.chats ?? [],
      blocked: waitsOn.some((entry) => !entry.done)
    },
    history: extra.history,
    decision: extra.decision,
    check: extra.check
  }
}

/** A plan's phases, "<plan> phase n: name", each waiting on the one before. */
export function seededPhases(
  goal: FleetGoal,
  phases: [name: string, status: StatusKey][]
): FleetTaskSummary[] {
  const made: FleetTaskSummary[] = []
  phases.forEach(([name, status], index) => {
    made.push(
      seededTask(goal.id, `${goal.name} phase ${index + 1}: ${name}`, status, {
        labels: ['phase'],
        waitsOn: made[index - 1]
      })
    )
  })
  return made
}

function ideas(goal: FleetGoal, count: number): FleetTaskSummary[] {
  return Array.from({ length: count }, (_, index) =>
    seededTask(goal.id, `Idea ${index + 1}`, 'todo')
  )
}

const feature = (id: string, name: string, order: number) =>
  seededGoal(id, name, { kind: 'feature', order })

export function seededRoadmap(): { roadmap: FleetRoadmap; tasks: FleetTaskSummary[] } {
  const features = [
    feature('f-tasks', 'Tasks & planning', 0),
    feature('f-chats', 'Chats & rooms', 1),
    feature('f-browser', 'Browser', 2),
    feature('f-calls', 'Calls', 3)
  ]
  const tasks: FleetTaskSummary[] = []
  const plans: FleetGoal[] = []
  const plan = (
    id: string,
    name: string,
    featureId: string | null,
    phases: [string, StatusKey][],
    extra: Partial<FleetGoal> = {}
  ): FleetGoal => {
    const goal = seededGoal(id, name, { featureId, ...extra })
    plans.push(goal)
    tasks.push(...seededPhases(goal, phases))
    return goal
  }
  const decide = (goal: FleetGoal, title: string) =>
    tasks.push(seededTask(goal.id, title, 'todo', { labels: ['decision'] }))
  const check = (goal: FleetGoal, title: string) =>
    tasks.push(seededTask(goal.id, title, 'todo', { labels: ['verify'] }))

  const redesign = plan('p-redesign', 'Tasks redesign', 'f-tasks', [
    ['Data', 'done'],
    ['Tasks tab', 'doing'],
    ['Now tab', 'todo'],
    ['Task page', 'todo'],
    ['Plan + roadmap', 'todo'],
    ['Decisions', 'todo']
  ])
  decide(redesign, 'Where should a plan log show?')
  plan('p-checks', 'Check steps with Pass / Fail', 'f-tasks', [
    ['Steps', 'todo'],
    ['Review queue', 'todo']
  ])
  plan('p-branch', 'Task files on their own branch', 'f-tasks', [], {
    approval: 'draft',
    horizon: 'later'
  })
  for (const [id, name] of [
    ['p-trackers', 'Task trackers'],
    ['p-projects', 'Projects in Tasks'],
    ['p-work', 'Work tracking'],
    ['p-keys', 'Task keys'],
    ['p-tidy', 'Tidy'],
    ['p-import', 'Import']
  ]) {
    plan(id, name, 'f-tasks', [['Build', 'done']], { done: true })
  }
  plan('p-screens', 'Simple screens', 'f-chats', [
    ['Rows', 'done'],
    ['Cards', 'done'],
    ['Header', 'done'],
    ['Pills', 'done'],
    ['Menus', 'done'],
    ['Empty states', 'done'],
    ['Drop room map', 'doing'],
    ['Tidy', 'todo']
  ])
  plan('p-recap', 'Session recap', 'f-chats', [
    ['Model', 'done'],
    ['Strip', 'done'],
    ['Lines', 'done'],
    ['Worker rows', 'doing'],
    ['Recap on phone', 'todo']
  ])
  const rooms = plan(
    'p-rooms',
    'Many chats per room',
    'f-chats',
    [
      ['Model', 'todo'],
      ['Switcher', 'todo'],
      ['Handoff', 'todo']
    ],
    { approval: 'draft' }
  )
  decide(rooms, 'One composer or one per chat?')
  decide(rooms, 'Where does the switcher sit?')
  plan('p-roomtree', 'Room tree', 'f-chats', [['Build', 'done']], { done: true })
  plan('p-chatwt', 'Chat worktrees', 'f-chats', [['Build', 'done']], { done: true })
  plan('p-urls', 'More URLs', 'f-browser', [
    ['Chat links', 'done'],
    ['Room links', 'review'],
    ['File at line', 'todo'],
    ['Share', 'todo']
  ])
  const streaming = plan(
    'p-streaming',
    'Essential sites: streaming',
    'f-browser',
    [
      ['Engine', 'done'],
      ['Pill', 'done'],
      ['Auto move', 'review']
    ],
    { horizon: 'next', order: 0 }
  )
  check(streaming, 'Protected video plays in a WebKit tab')
  plan(
    'p-github',
    'GitHub in the right sidebar',
    'f-browser',
    [
      ['Panel', 'todo'],
      ['Reviews', 'todo'],
      ['Checks', 'todo']
    ],
    { order: 1 }
  )
  plan(
    'p-present',
    'Presentation mode',
    'f-browser',
    [
      ['Mode', 'todo'],
      ['Remote', 'todo']
    ],
    { horizon: 'later' }
  )
  plan(
    'p-wiki',
    'Wikipedia tools',
    'f-browser',
    [
      ['Search', 'todo'],
      ['Reader', 'todo'],
      ['Links', 'todo']
    ],
    { horizon: 'later' }
  )
  plan('p-adblock', 'Ad blocker', 'f-browser', [['Build', 'done']], { done: true })
  plan('p-calls', 'Calls from a recorder', 'f-calls', [
    ['Import', 'done'],
    ['Notes', 'done'],
    ['Speakers', 'review'],
    ['Search', 'todo']
  ])
  for (const [id, name, count] of [
    ['p-ideas-a', 'Agent A ideas', 14],
    ['p-ideas-b', 'Agent B ideas', 22]
  ] as const) {
    const goal = seededGoal(id, name, { horizon: 'later' })
    plans.push(goal)
    tasks.push(...ideas(goal, count))
  }
  return {
    tasks,
    roadmap: {
      projectId: 'demo',
      features,
      plans: byRoadmapOrder(plans).map((goal) =>
        roadmapPlan(
          goal,
          tasks.filter((task) => task.planning?.goalId === goal.id)
        )
      )
    }
  }
}
