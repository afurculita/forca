import { describe, expect, it } from 'vitest'
import type {
  AgentJournalItemBody,
  AgentJournalRenderItem
} from '../../agent-session/journal/agent-session-journal-types'
import { chatExportItemsFromJournal } from './chat-export-items'
import {
  buildChatExportJson,
  buildChatExportMarkdown,
  chatExportFileName
} from './chat-export-builders'

const T0 = Date.UTC(2026, 11, 14, 10, 0, 0)

function row(
  sequence: number,
  body: AgentJournalItemBody,
  extra: Partial<AgentJournalRenderItem> = {}
): AgentJournalRenderItem {
  return {
    itemId: `item-${sequence}`,
    revision: 1,
    body,
    sequence,
    observedAt: T0 + sequence * 1000,
    ...extra
  }
}

const JOURNAL: AgentJournalRenderItem[] = [
  // Out of order on purpose: the export sorts by sequence.
  row(3, {
    kind: 'tool-call',
    name: 'Bash',
    input: { command: 'ls -la' },
    state: 'completed'
  }),
  row(1, { kind: 'message', role: 'user', blocks: [{ type: 'text', text: 'List the files' }] }),
  row(2, { kind: 'turn', turnId: 't1', state: 'running', startedAt: T0 }),
  row(4, { kind: 'status', text: 'Compacting context' }),
  row(5, {
    kind: 'message',
    role: 'reasoning',
    blocks: [{ type: 'text', text: 'thinking out loud' }]
  }),
  row(6, {
    kind: 'approval',
    title: 'Run rm -rf build',
    detail: null,
    options: [
      { id: 'yes', label: 'Allow once', intent: 'allow_once' },
      { id: 'no', label: 'Deny', intent: 'reject_once' }
    ],
    resolution: { state: 'resolved', selectedOptionId: 'yes', resolvedBy: null, resolvedAt: T0 }
  }),
  row(7, {
    kind: 'question',
    question: 'Which folder?',
    options: [
      { id: 'src', label: 'src' },
      { id: 'docs', label: 'docs' }
    ],
    resolution: {
      state: 'resolved',
      selectedOptionId: 'docs',
      resolvedBy: null,
      resolvedAt: T0
    }
  }),
  row(8, {
    kind: 'diff',
    path: 'a.ts',
    patch: { head: '', byteLength: 0, digest: '', truncated: false }
  }),
  row(9, {
    kind: 'message',
    role: 'assistant',
    blocks: [{ type: 'text', text: 'Here are the files.' }]
  }),
  row(
    10,
    {
      kind: 'message',
      role: 'assistant',
      blocks: [{ type: 'text', text: 'subagent words' }]
    },
    { agentId: 'sub-1' }
  )
]

describe('chatExportItemsFromJournal', () => {
  it('keeps what a person reads, in journal order, and drops internal rows', () => {
    const items = chatExportItemsFromJournal(JOURNAL)
    expect(items.map((item) => item.type)).toEqual([
      'message',
      'tool',
      'approval',
      'question',
      'files-changed',
      'message'
    ])
    expect(items[1]).toMatchObject({ name: 'Bash', summary: 'ls -la', status: 'completed' })
    expect(items[2]).toMatchObject({ title: 'Run rm -rf build', answer: 'Allow once' })
    expect(items[3]).toMatchObject({ question: 'Which folder?', answer: 'docs' })
  })

  it('leaves the answer empty on a cancelled request', () => {
    const items = chatExportItemsFromJournal([
      row(1, {
        kind: 'approval',
        title: 'Edit file',
        detail: null,
        options: [{ id: 'yes', label: 'Allow' }],
        resolution: {
          state: 'cancelled',
          selectedOptionId: null,
          resolvedBy: null,
          resolvedAt: null
        }
      })
    ])
    expect(items[0]).toMatchObject({ answer: null, status: 'cancelled' })
  })
})

describe('buildChatExportMarkdown', () => {
  it('writes the title, agent, date and one section per speaker', () => {
    const markdown = buildChatExportMarkdown({
      title: 'File listing',
      agent: 'Claude',
      exportedAt: T0,
      items: chatExportItemsFromJournal(JOURNAL)
    })
    expect(markdown).toBe(
      [
        '# File listing',
        '',
        '- Agent: Claude',
        '- Exported: 2026-12-14T10:00:00.000Z',
        '',
        '## You',
        '',
        'List the files',
        '',
        '## Claude',
        '',
        '- Tool `Bash`: ls -la',
        '',
        '**Approval:** Run rm -rf build',
        '**Answer:** Allow once',
        '',
        '**Question:** Which folder?',
        '**Answer:** docs',
        '',
        '- Changed `a.ts`',
        '',
        'Here are the files.',
        ''
      ].join('\n')
    )
  })
})

describe('buildChatExportJson', () => {
  it('writes a stable version 1 shape with ISO times', () => {
    const json: unknown = JSON.parse(
      buildChatExportJson({
        title: 'File listing',
        agent: 'Claude',
        exportedAt: T0,
        items: chatExportItemsFromJournal(JOURNAL).slice(0, 2)
      })
    )
    expect(json).toEqual({
      version: 1,
      title: 'File listing',
      agent: 'Claude',
      exportedAt: '2026-12-14T10:00:00.000Z',
      items: [
        { type: 'message', role: 'user', text: 'List the files', at: '2026-12-14T10:00:01.000Z' },
        {
          type: 'tool',
          name: 'Bash',
          summary: 'ls -la',
          status: 'completed',
          at: '2026-12-14T10:00:03.000Z'
        }
      ]
    })
  })
})

describe('chatExportFileName', () => {
  it('turns the title into a safe file name with the right extension', () => {
    expect(chatExportFileName('Fix: a/b "quotes"?', 'markdown')).toBe('Fix_ a_b _quotes__.md')
    expect(chatExportFileName('   ', 'json')).toBe('chat.json')
  })
})
