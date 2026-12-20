import { describe, expect, it } from 'vitest'
import type { FleetGoal } from './goal-types'
import type { FleetTaskSummary, TaskStatus } from './tracker-types'
import { goalsByFeature, sidebarWork, type SidebarGoal } from './sidebar-work'

const todo: TaskStatus = { id: 'todo', label: 'To do', category: 'todo' }
const doing: TaskStatus = { id: 'doing', label: 'In progress', category: 'doing' }
const done: TaskStatus = { id: 'done', label: 'Done', category: 'done' }

function task(
  id: string,
  status: TaskStatus,
  extra: { labels?: string[]; goal?: string; chats?: string[]; updated?: string } = {}
): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: 'p1', id },
    key: `LOCAL-${id}`,
    title: `Task ${id}`,
    status,
    assignee: null,
    labels: extra.labels ?? [],
    priority: null,
    due: null,
    url: null,
    createdAt: `2026-12-0${id}T00:00:00Z`,
    updatedAt: extra.updated ?? `2026-12-0${id}T00:00:00Z`,
    planning: {
      goalId: extra.goal ?? null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: extra.chats ?? [],
      blocked: false
    }
  }
}

function goal(id: string, done = false): FleetGoal {
  return {
    id,
    name: id,
    description: '',
    color: null,
    targetDate: null,
    done,
    approval: 'approved',
    planChat: null,
    sentBack: null,
    kind: 'plan',
    projectId: null,
    featureId: null,
    log: [],
    createdAt: '',
    updatedAt: ''
  }
}

describe('sidebar work', () => {
  const tasks = [
    task('1', done, { labels: ['phase'], goal: 'plan', chats: ['c1'] }),
    task('2', doing, { labels: ['phase'], goal: 'plan', chats: ['c1'], updated: '2026-12-09' }),
    task('3', todo, { labels: ['phase'], goal: 'plan' }),
    task('4', todo, { labels: ['verify'], goal: 'plan' }),
    task('5', todo, { labels: ['decision'], goal: 'plan', chats: ['c2'] }),
    task('6', todo, { goal: 'old' }),
    task('7', done, { goal: 'finished' })
  ]
  const work = sidebarWork(tasks, [goal('plan'), goal('old', true), goal('finished')], {
    chatIds: new Set(['c1', 'c2']),
    linked: new Set(['forca-task:///local/p1/3'])
  })

  it('lists open tasks this workspace or its chats work on, in progress first', () => {
    expect(work.now.map((n) => [n.task.ref.id, n.via])).toEqual([
      ['2', 'chat'],
      ['3', 'workspace']
    ])
  })

  it('puts decisions before things to verify under Needs you', () => {
    expect(work.needsYou.map((t) => t.ref.id)).toEqual(['5', '4'])
  })

  it('splits open goals from done ones and lists each goal phases in order', () => {
    expect(work.goals.map((g) => g.goal.id)).toEqual(['plan'])
    expect(work.doneGoals.map((g) => g.goal.id).sort()).toEqual(['finished', 'old'])
    const plan = work.goals[0]
    expect(plan.phases.map((t) => t.ref.id)).toEqual(['1', '2', '3'])
    expect(plan.progress).toEqual({ done: 1, total: 5 })
    expect(plan.line).toBe('1 of 3 phases · 1 decision · 1 to verify')
  })

  it('leaves out tasks a chat only created and nobody started', () => {
    const planned = sidebarWork([task('8', todo, { labels: ['phase'], chats: ['c3'] })], [], {
      chatIds: new Set(['c3']),
      linked: new Set()
    })
    expect(planned.now).toEqual([])
    expect(planned.chatTask.has('c3')).toBe(false)
  })

  it('gives each chat the task it is busiest on', () => {
    expect(work.chatTask.get('c1')?.ref.id).toBe('2')
    // A chat that only asked a question works on nothing; the question is under Needs you.
    expect(work.chatTask.has('c2')).toBe(false)
  })

  it('offers to start the next phase only when no phase is in progress', () => {
    expect(work.goals[0].startable).toBeNull()
    const waiting = { ...tasks[2], planning: { ...tasks[2].planning!, blocked: true } }
    const after = sidebarWork([tasks[0], { ...tasks[1], status: done }, waiting], [goal('plan')], {
      chatIds: new Set(),
      linked: new Set()
    })
    expect(after.goals[0].startable).toBeNull()
    const ready = sidebarWork([tasks[0], { ...tasks[1], status: done }, tasks[2]], [goal('plan')], {
      chatIds: new Set(),
      linked: new Set()
    })
    expect(ready.goals[0].startable?.ref.id).toBe('3')
    const draft = sidebarWork(
      [tasks[0], { ...tasks[1], status: done }, tasks[2]],
      [{ ...goal('plan'), approval: 'draft' }],
      { chatIds: new Set(), linked: new Set() }
    )
    expect(draft.goals[0].startable).toBeNull()
  })
})

describe('goalsByFeature', () => {
  const row = (id: string, featureId: string | null = null): SidebarGoal => ({
    goal: {
      ...goal(id),
      featureId,
      kind: featureId === null && id.startsWith('f') ? 'feature' : 'plan'
    },
    progress: { done: 0, total: 1 },
    line: '',
    phases: [],
    startable: null
  })

  it('keeps a feature plans together and names the feature when its own row is missing', () => {
    const list = [row('p1', 'fa'), row('loose'), row('p2', 'fa'), row('fb'), row('p3', 'fb')]
    expect(goalsByFeature(list).map(({ work, heading }) => [work.goal.id, heading])).toEqual([
      ['p1', 'fa'],
      ['p2', null],
      ['loose', null],
      ['fb', null],
      ['p3', null]
    ])
  })
})
