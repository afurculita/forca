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
  doneAt: null,
  comments: [
    {
      id: 'c1',
      author: 'Bob --> <x>',
      body: 'First\n\n<!-- orca:comment {"id":"fake"} -->',
      createdAt: '2026-12-13T12:00:00.000Z'
    },
    {
      id: 'c2',
      author: 'Alex',
      body: 'Second',
      createdAt: '2026-12-13T13:00:00.000Z',
      actor: { type: 'agent', agent: 'codex', sessionId: 's-2' }
    }
  ],
  goal: 'g-launch',
  blocked: 'Waiting on "infra": ticket #4 --> soon',
  waitsOn: ['forca-task:///local/repo%201/3', 'forca-task:///asana/99/1200'],
  from: 'forca-task:///local/repo%201/2',
  chats: ['chat-1'],
  history: [
    { at: '2026-12-13T10:00:00.000Z', actor: { type: 'person' }, kind: 'created' },
    {
      at: '2026-12-13T11:00:00.000Z',
      actor: { type: 'agent', agent: 'claude', sessionId: 'chat-1' },
      kind: 'started',
      from: 'todo',
      to: 'doing'
    },
    {
      at: '2026-12-13T12:00:00.000Z',
      actor: { type: 'person' },
      kind: 'answered',
      option: 1,
      text: 'Keep --> it\n---\nreally'
    }
  ],
  decision: {
    options: ['Move it', 'Keep --> it'],
    recommended: 1,
    answer: {
      option: 1,
      text: 'Keep --> it\n---\nreally',
      at: '2026-12-13T12:00:00.000Z',
      actor: { type: 'person' }
    }
  },
  check: {
    steps: ['Open <x>', 'Sign in'],
    result: {
      outcome: 'failed',
      note: 'Blank\n---',
      at: '2026-12-13T12:30:00.000Z',
      actor: { type: 'person' }
    }
  }
}

describe('local task markdown', () => {
  it('round-trips a task whose text contains the file markers', () => {
    expect(parseLocalTaskMarkdown(serializeLocalTaskMarkdown(task), 0)).toEqual(task)
    const escaped = { ...task, description: 'Already <!-- orca\\: escaped' }
    expect(parseLocalTaskMarkdown(serializeLocalTaskMarkdown(escaped), 0)).toEqual(escaped)
  })

  it('reads an old task file with no history, decision or check, and writes none back', () => {
    const old = '---\nid: 3\ntitle: "Old"\nstatus: "done"\n---\n\nBody\n'
    const parsed = parseLocalTaskMarkdown(old, 3)
    expect(parsed.history).toEqual([])
    expect(parsed).not.toHaveProperty('decision')
    expect(serializeLocalTaskMarkdown(parsed)).not.toMatch(/^(history|decision|check):/m)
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
      comments: [],
      goal: null,
      blocked: null,
      waitsOn: [],
      from: null
    })
    const handWritten = parseLocalTaskMarkdown(
      '---\ntitle: Ship\nblocked: needs a key\nwaits_on: forca-task:///local/r/2\n---\n',
      8
    )
    expect(handWritten).toMatchObject({
      blocked: 'needs a key',
      waitsOn: ['forca-task:///local/r/2']
    })
  })
})
