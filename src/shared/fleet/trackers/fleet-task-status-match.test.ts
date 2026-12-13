import { describe, expect, it } from 'vitest'
import { matchTaskStatus, refFromFleetTaskUri } from './fleet-task-status-match'
import { fleetTaskUri, type TaskStatus } from './tracker-types'

describe('fleet board status sync', () => {
  it('reads back the task a forca-task link names, even with odd ids', () => {
    const ref = { adapter: 'custom:ops' as const, sourceId: 'a/b c', id: 'X-1/2' }
    expect(refFromFleetTaskUri(fleetTaskUri(ref))).toEqual(ref)
    expect(refFromFleetTaskUri('https://app.asana.com/0/1/2')).toBeNull()
    expect(refFromFleetTaskUri('forca-task:///nope/x/1')).toBeNull()
  })

  it('moves a task to the status named like the board column, else one of the same kind', () => {
    const statuses: TaskStatus[] = [
      { id: 'backlog', label: 'Backlog', category: 'todo' },
      { id: 'todo', label: 'To do', category: 'todo' },
      { id: 'doing', label: 'In progress', category: 'doing' },
      { id: 'done', label: 'Done', category: 'done' }
    ]
    const pick = (id: string, label: string) => matchTaskStatus({ id, label }, statuses)?.id
    expect(pick('todo', 'Todo')).toBe('todo')
    expect(pick('in-review', 'In review')).toBe('doing')
    expect(pick('completed', 'Done')).toBe('done')
    expect(pick('shipped', 'Shipped')).toBe('done')
    expect(matchTaskStatus({ id: 'x', label: 'Waiting' }, [])).toBeNull()
  })
})
