import { describe, expect, it } from 'vitest'
import type { FleetTaskSummary } from '../../../shared/fleet/trackers/tracker-types'
import { matchesQuery } from './tracker-query'

const task = (goalId: string | null): FleetTaskSummary => ({
  ref: { adapter: 'local', sourceId: 'repo', id: '1' },
  key: 'FOR-1',
  title: 'One',
  status: null,
  assignee: null,
  labels: [],
  priority: null,
  due: null,
  url: null,
  createdAt: null,
  updatedAt: null,
  planning: { goalId, blockedReason: null, waitsOn: [], cameFrom: null, chats: [], blocked: false }
})

describe('matchesQuery goal filter', () => {
  it('keeps tasks in the goal, or in no goal for null, and ignores it when left out', () => {
    expect(matchesQuery(task('g-1'), { sourceId: 'repo', goalId: 'g-1' })).toBe(true)
    expect(matchesQuery(task('g-2'), { sourceId: 'repo', goalId: 'g-1' })).toBe(false)
    expect(matchesQuery(task(null), { sourceId: 'repo', goalId: null })).toBe(true)
    expect(matchesQuery(task('g-1'), { sourceId: 'repo', goalId: null })).toBe(false)
    expect(matchesQuery(task('g-1'), { sourceId: 'repo' })).toBe(true)
  })
})
