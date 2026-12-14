import { describe, expect, it } from 'vitest'
import type { TaskStatus } from './tracker-types'
import { autoStatusMove, furthestEvent } from './fleet-auto-status'

const local: TaskStatus[] = [
  { id: 'backlog', label: 'Backlog', category: 'todo' },
  { id: 'todo', label: 'To do', category: 'todo' },
  { id: 'doing', label: 'In progress', category: 'doing' },
  { id: 'review', label: 'In review', category: 'doing' },
  { id: 'done', label: 'Done', category: 'done' }
]
const asana: TaskStatus[] = [
  { id: 's1', label: 'To do', category: 'todo' },
  { id: 's2', label: 'Doing', category: 'doing' },
  { id: 'COMPLETED', label: 'Completed', category: 'done' }
]
const at = (statuses: TaskStatus[], id: string) => statuses.find((s) => s.id === id) ?? null

describe('automatic task moves', () => {
  it('moves a task forward as its work moves', () => {
    expect(autoStatusMove('started', at(local, 'todo'), local)?.id).toBe('doing')
    expect(autoStatusMove('started', at(local, 'backlog'), local)?.id).toBe('doing')
    expect(autoStatusMove('review', at(local, 'doing'), local)?.id).toBe('review')
    expect(autoStatusMove('done', at(local, 'review'), local)?.id).toBe('done')
  })

  it('never moves a task back', () => {
    expect(autoStatusMove('started', at(local, 'review'), local)).toBeNull()
    expect(autoStatusMove('started', at(local, 'done'), local)).toBeNull()
    expect(autoStatusMove('review', at(local, 'done'), local)).toBeNull()
    expect(autoStatusMove('done', at(local, 'done'), local)).toBeNull()
  })

  it('skips review on a tracker without a review status', () => {
    expect(autoStatusMove('review', at(asana, 's2'), asana)).toBeNull()
    expect(autoStatusMove('started', at(asana, 's1'), asana)?.id).toBe('s2')
    expect(autoStatusMove('done', at(asana, 's2'), asana)?.id).toBe('COMPLETED')
  })

  it('acts on the furthest event only', () => {
    expect(furthestEvent(['started', 'review', 'done'])).toBe('done')
    expect(furthestEvent(['started'])).toBe('started')
    expect(furthestEvent([])).toBeNull()
  })
})
