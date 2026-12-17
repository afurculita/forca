import { describe, expect, it } from 'vitest'
import { addLocalComment, applyLocalPatch, findLocalStatus, newLocalTask } from './local-task-patch'

const SELF = 'forca-task:///local/repo/1'
const MADE = '2025-01-01T00:00:00.000Z'
const NOW = '2026-12-17T12:00:00.000Z'

describe('findLocalStatus', () => {
  it("finds Won't do by label or id, ignoring case and punctuation", () => {
    expect(findLocalStatus("won't do")?.id).toBe('wontdo')
    expect(findLocalStatus('Wont do')?.category).toBe('done')
    expect(findLocalStatus('wontdo')?.label).toBe("Won't do")
    expect(findLocalStatus('In progress')?.id).toBe('doing')
    expect(findLocalStatus('wontfix')).toBeNull()
  })
})

describe('applyLocalPatch done time', () => {
  const open = newLocalTask(1, 'Task', MADE)

  it('stamps now when a task moves to Done', () => {
    expect(applyLocalPatch(open, { statusId: 'done' }, NOW, SELF).doneAt).toBe(NOW)
  })

  it('takes a given done time', () => {
    const task = applyLocalPatch(
      open,
      { statusId: 'wontdo', doneAt: '2025-02-01T00:00:00.000Z' },
      NOW,
      SELF
    )
    expect(task).toMatchObject({ status: 'wontdo', doneAt: '2025-02-01T00:00:00.000Z' })
  })

  it('closes an open task as Done when only a done time is given', () => {
    const task = applyLocalPatch(open, { doneAt: '2025-02-01T00:00:00.000Z' }, NOW, SELF)
    expect(task.status).toBe('done')
  })

  it("keeps the done time from Done to Won't do and clears it on reopening", () => {
    const done = applyLocalPatch(
      open,
      { statusId: 'done', doneAt: '2025-02-01T00:00:00.000Z' },
      NOW,
      SELF
    )
    expect(applyLocalPatch(done, { statusId: 'wontdo' }, NOW, SELF).doneAt).toBe(
      '2025-02-01T00:00:00.000Z'
    )
    expect(applyLocalPatch(done, { statusId: 'todo' }, NOW, SELF).doneAt).toBeNull()
  })

  it('refuses a done time with an open status or before the task was made', () => {
    expect(() => applyLocalPatch(open, { statusId: 'doing', doneAt: NOW }, NOW, SELF)).toThrow(
      /closed status/
    )
    expect(() => applyLocalPatch(open, { doneAt: '2024-06-01T00:00:00.000Z' }, NOW, SELF)).toThrow(
      /before the task was made/
    )
  })
})

describe('addLocalComment', () => {
  it('keeps comments in time order and moves the last change only forward', () => {
    let task = { ...newLocalTask(1, 'Task', MADE), updatedAt: '2025-03-01T00:00:00.000Z' }
    task = addLocalComment(
      task,
      { body: 'late', author: 'a', at: '2025-02-10T00:00:00.000Z' },
      NOW
    ).task
    task = addLocalComment(
      task,
      { body: 'early', author: 'a', at: '2025-01-10T00:00:00.000Z' },
      NOW
    ).task
    expect(task.comments.map((c) => c.body)).toEqual(['early', 'late'])
    expect(task.updatedAt).toBe('2025-03-01T00:00:00.000Z')
    task = addLocalComment(task, { body: 'now', author: 'a' }, NOW).task
    expect(task.updatedAt).toBe(NOW)
    expect(new Set(task.comments.map((c) => c.id)).size).toBe(3)
  })
})
