import { describe, expect, it } from 'vitest'
import {
  mentionedRepoPaths,
  parseReflectReply,
  REFLECT_LIMITS,
  reflectChatsText,
  reflectPrompt
} from './agent-memory-reflect-prompt'
import {
  claudeRecordSaid,
  codexRecordSaid,
  geminiSessionSaid
} from './agent-memory-transcript-lines'

describe('parseReflectReply', () => {
  it('keeps valid ops from a fenced array and counts the rest', () => {
    const reply = [
      'Here you go:',
      '```json',
      JSON.stringify([
        { op: 'add', scope: 'you', kind: 'preference', text: 'Short replies' },
        { op: 'retire', scope: 'project', line: 'L2#abcd', reason: 'stale' },
        { op: 'add', scope: 'elsewhere', kind: 'fact', text: 'Bad scope' },
        { op: 'delete', line: 'L1#0000' }
      ]),
      '```'
    ].join('\n')
    const parsed = parseReflectReply(reply)
    expect(parsed?.ops.map((op) => op.op)).toEqual(['add', 'retire'])
    expect(parsed?.invalid).toBe(2)
  })

  it('reads a bare array, an empty one, and nothing', () => {
    expect(parseReflectReply('[]')).toEqual({ ops: [], invalid: 0 })
    expect(parseReflectReply('Nothing to change.')).toBeNull()
  })
})

describe('reflectChatsText', () => {
  it('keeps each chat to its share, newest words last', () => {
    const long = 'x'.repeat(REFLECT_LIMITS.chatChars + 500)
    const text = reflectChatsText([
      {
        agent: 'Codex',
        title: 'fix',
        updatedAt: '2026-12-13T10:00:00Z',
        said: [{ by: 'person', text: long }]
      }
    ])
    expect(text.startsWith('### Codex · "fix" · 2026-12-13\n…')).toBe(true)
    expect(text.length).toBeLessThan(REFLECT_LIMITS.chatChars + 100)
  })
})

describe('reflectPrompt', () => {
  it('names stale lines and the scopes it may change', () => {
    const prompt = reflectPrompt({
      memories: [
        { scope: 'you', label: 'You', snapshot: 'L1#aaaa - 2026-12-01 Prefers: tabs', stale: [] },
        {
          scope: 'project',
          label: 'Project app',
          snapshot: 'L1#bbbb - 2026-12-01 Fact: entry is `src/old.ts`',
          stale: [{ ref: 'L1#bbbb', path: 'src/old.ts' }]
        }
      ],
      chats: []
    })
    expect(prompt).toContain('L1#bbbb names `src/old.ts`, which no longer exists')
    expect(prompt).toContain('"scope":"you" or "project"')
  })
})

describe('mentionedRepoPaths', () => {
  it('finds relative file paths in backticks only', () => {
    expect(
      mentionedRepoPaths(
        'See `src/main/app.ts:12`, `README.md`, `/etc/hosts`, `~/x/y.md`, `src/**/*.ts` and src/plain.ts'
      )
    ).toEqual(['src/main/app.ts'])
  })
})

describe('transcript lines', () => {
  it('reads Claude text, skipping tool results, meta and reminders', () => {
    expect(claudeRecordSaid({ type: 'user', message: { content: 'no, use pnpm' } })).toEqual({
      by: 'person',
      text: 'no, use pnpm'
    })
    expect(
      claudeRecordSaid({
        type: 'user',
        message: { content: [{ type: 'tool_result', content: 'ok' }] }
      })
    ).toBeNull()
    expect(claudeRecordSaid({ type: 'user', isMeta: true, message: { content: 'x' } })).toBeNull()
    expect(
      claudeRecordSaid({
        type: 'user',
        message: { content: '<system-reminder>hidden</system-reminder>' }
      })
    ).toBeNull()
    expect(
      claudeRecordSaid({
        type: 'assistant',
        message: {
          content: [
            { type: 'thinking', thinking: 'hm' },
            { type: 'text', text: 'Done.' }
          ]
        }
      })
    ).toEqual({ by: 'agent', text: 'Done.' })
  })

  it('reads Codex messages, skipping developer text and injected context', () => {
    const message = (role: string, type: string, text: string) => ({
      type: 'response_item',
      payload: { type: 'message', role, content: [{ type, text }] }
    })
    expect(codexRecordSaid(message('user', 'input_text', 'ship it'))).toEqual({
      by: 'person',
      text: 'ship it'
    })
    expect(codexRecordSaid(message('developer', 'input_text', 'rules'))).toBeNull()
    expect(
      codexRecordSaid(
        message('user', 'input_text', '<environment_context>cwd</environment_context>')
      )
    ).toBeNull()
    expect(
      codexRecordSaid(message('user', 'input_text', '## Shared memory changed\n...'))
    ).toBeNull()
    expect(codexRecordSaid(message('assistant', 'output_text', 'OK'))).toEqual({
      by: 'agent',
      text: 'OK'
    })
  })

  it('reads Gemini session messages', () => {
    expect(
      geminiSessionSaid({
        messages: [
          { type: 'user', content: 'hi' },
          { type: 'info', content: 'x' },
          { type: 'gemini', content: 'hello' }
        ]
      })
    ).toEqual([
      { by: 'person', text: 'hi' },
      { by: 'agent', text: 'hello' }
    ])
  })
})
