import { describe, expect, it } from 'vitest'
import type { FleetGoal } from './goal-types'
import type { FleetTaskSummary } from './tracker-types'
import { finishedPlans, STALE_AFTER_MS, staleTasks } from './tidy-types'

const goal = (id: string, extra: Partial<FleetGoal> = {}): FleetGoal => ({
  id,
  name: id,
  description: '',
  color: null,
  targetDate: null,
  done: false,
  approval: 'approved',
  planChat: null,
  sentBack: null,
  kind: 'plan',
  projectId: null,
  featureId: null,
  log: [],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...extra
})

type Task = Pick<FleetTaskSummary, 'status' | 'planning' | 'updatedAt'>
const task = (category: 'todo' | 'doing' | 'done', goalId: string | null, extra = {}): Task => ({
  status: { id: category, label: category, category },
  updatedAt: '2026-12-01T00:00:00Z',
  planning: { goalId, blockedReason: null, waitsOn: [], cameFrom: null, chats: [], blocked: false },
  ...extra
})

describe('finishedPlans', () => {
  it('closes approved open plans whose tasks are all done, and nothing else', () => {
    const goals = [
      goal('done-all'),
      goal('one-open'),
      goal('empty'),
      goal('feature', { kind: 'feature' }),
      goal('draft', { approval: 'draft' }),
      goal('kept'),
      goal('closed', { done: true })
    ]
    const tasks = [
      task('done', 'done-all'),
      task('done', 'one-open'),
      task('todo', 'one-open'),
      task('done', 'feature'),
      task('done', 'draft'),
      task('done', 'kept'),
      task('done', 'closed')
    ]
    expect(finishedPlans(goals, tasks, new Set(['kept'])).map((g) => g.id)).toEqual(['done-all'])
  })
})

describe('staleTasks', () => {
  const now = Date.parse('2026-12-01T00:00:00Z') + STALE_AFTER_MS
  const withChats = (chats: string[], extra = {}) =>
    task('doing', null, {
      planning: {
        goalId: null,
        blockedReason: null,
        waitsOn: [],
        cameFrom: null,
        chats,
        blocked: false
      },
      ...extra
    })

  it('sends back in-progress tasks a day old whose chats have all ended', () => {
    const ended = withChats(['a', 'b'])
    const oneOpen = withChats(['a', 'open'])
    const fresh = withChats(['a'], { updatedAt: '2026-12-01T12:00:00Z' })
    const byPerson = withChats([])
    const notStarted = task('todo', null)
    expect(
      staleTasks([ended, oneOpen, fresh, byPerson, notStarted], now, (id) => id === 'open')
    ).toEqual([ended])
  })
})
