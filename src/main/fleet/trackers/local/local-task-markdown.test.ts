import { describe, expect, it } from 'vitest'
import { parseLocalTaskMarkdown, serializeLocalTaskMarkdown } from './local-task-markdown'
import type { LocalTask } from './local-task-model'

const task: LocalTask = {
  id: 12,
  title: 'Fix "login": redirect --> loop',
  description: '# Steps\n\n---\n\nSee <!-- orca:comments --> in text? No: code `---`.',
  status: 'doing',
  assignee: 'Alex',
  labels: ['bug', 'ui, auth'],
  priority: 'high',
  due: '2026-12-20',
  createdAt: '2026-12-13T10:00:00.000Z',
  updatedAt: '2026-12-13T11:00:00.000Z',
  comments: [
    {
      id: 'c1',
      author: 'Bob --> <x>',
      body: 'First\n\n<!-- orca:comment {"id":"fake"} -->',
      createdAt: '2026-12-13T12:00:00.000Z'
    },
    { id: 'c2', author: 'Alex', body: 'Second', createdAt: '2026-12-13T13:00:00.000Z' }
  ]
}

describe('local task markdown', () => {
  it('round-trips a task whose text contains the file markers', () => {
    expect(parseLocalTaskMarkdown(serializeLocalTaskMarkdown(task), 0)).toEqual(task)
    const escaped = { ...task, description: 'Already <!-- orca\\: escaped' }
    expect(parseLocalTaskMarkdown(serializeLocalTaskMarkdown(escaped), 0)).toEqual(escaped)
  })

  it('reads hand-written front matter with unquoted values', () => {
    const parsed = parseLocalTaskMarkdown(
      '---\ntitle: Write docs\nstatus: done\nlabels: docs, ux\n---\n\nBody\n',
      7
    )
    expect(parsed).toMatchObject({
      id: 7,
      title: 'Write docs',
      status: 'done',
      labels: ['docs', 'ux'],
      description: 'Body',
      comments: []
    })
  })
})
