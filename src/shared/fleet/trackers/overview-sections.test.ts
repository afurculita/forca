import { describe, expect, it } from 'vitest'
import type { FleetTaskSummary, TaskStatus } from './tracker-types'
import { overviewSections } from './overview-sections'

const status = (id: string, label: string, category: TaskStatus['category']): TaskStatus => ({
  id,
  label,
  category
})
const todo = status('todo', 'To do', 'todo')
const doing = status('doing', 'In progress', 'doing')
const review = status('review', 'In review', 'doing')
const done = status('done', 'Done', 'done')

function task(id: string, s: TaskStatus, extra: Partial<FleetTaskSummary> = {}): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: extra.ref?.sourceId ?? 'p1', id },
    key: `LOCAL-${id}`,
    title: id,
    status: s,
    assignee: null,
    labels: [],
    priority: null,
    due: null,
    url: null,
    createdAt: null,
    updatedAt: '2026-12-01T00:00:00Z',
    planning: {
      goalId: null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: [],
      blocked: false
    },
    ...extra
  }
}

const blocked = {
  goalId: 'g1',
  blockedReason: 'key',
  waitsOn: [],
  cameFrom: null,
  chats: [],
  blocked: true
}

describe('overview sections', () => {
  it('puts each task in the first section that fits', () => {
    const tasks = [
      task('1', doing),
      task('2', doing, { planning: blocked }),
      task('3', review),
      task('4', todo, { priority: 'low' }),
      task('5', todo, { priority: 'urgent' }),
      task('6', done),
      task('7', review)
    ]
    const s = overviewSections(tasks, { goalId: null, projectId: null }, (t) => t.ref.id === '7')
    expect(s.needsYou.map((t) => t.ref.id)).toEqual(['7'])
    expect(s.blocked.map((t) => t.ref.id)).toEqual(['2'])
    expect(s.inProgress.map((t) => t.ref.id)).toEqual(['1'])
    expect(s.inReview.map((t) => t.ref.id)).toEqual(['3'])
    expect(s.upNext.map((t) => t.ref.id)).toEqual(['5', '4'])
    expect(s.doneRecently.map((t) => t.ref.id)).toEqual(['6'])
  })

  it('filters by goal and project', () => {
    const tasks = [
      task('1', todo, { planning: { ...blocked, blocked: false } }),
      task('2', todo),
      task('3', todo, { ref: { adapter: 'local', sourceId: 'p2', id: '3' } })
    ]
    const none = () => false
    expect(
      overviewSections(tasks, { goalId: 'g1', projectId: null }, none).upNext.map((t) => t.ref.id)
    ).toEqual(['1'])
    expect(
      overviewSections(tasks, { goalId: null, projectId: 'p2' }, none).upNext.map((t) => t.ref.id)
    ).toEqual(['3'])
  })
})
