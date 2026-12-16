import { describe, expect, it } from 'vitest'
import { buildEnglishLinePrompt, parseEnglishLineReply } from './english-line-prompt'

describe('parseEnglishLineReply', () => {
  it('reads a command, even with text around the JSON', () => {
    expect(
      parseEnglishLineReply(
        'Sure:\n{"kind":"command","command":"ls -S | head -5","explain":"Biggest first."}\n'
      )
    ).toEqual({ kind: 'command', command: 'ls -S | head -5', explain: 'Biggest first.' })
  })

  it('keeps a command on one line', () => {
    const answer = parseEnglishLineReply('{"kind":"command","command":"ls\\n  -la"}')
    expect(answer).toEqual({ kind: 'command', command: 'ls -la', explain: '' })
  })

  it('reads a task', () => {
    expect(parseEnglishLineReply('{"kind":"task","summary":"Three steps."}')).toEqual({
      kind: 'task',
      summary: 'Three steps.'
    })
  })

  it.each(['no json here', '{"kind":"command","command":"  "}', '{"kind":"other"}', '{broken'])(
    'gives null for %s',
    (raw) => {
      expect(parseEnglishLineReply(raw)).toBeNull()
    }
  )
})

describe('buildEnglishLinePrompt', () => {
  const base = { laneId: 'l', request: 'list files', cwd: '/repo', platform: 'macOS', recent: '' }

  it('allows a task unless the user asked for a command only', () => {
    expect(buildEnglishLinePrompt(base)).toContain('Use "task" when')
    expect(buildEnglishLinePrompt({ ...base, commandOnly: true })).toContain(
      'Always use kind "command"'
    )
  })

  it('ends with the request', () => {
    expect(buildEnglishLinePrompt(base).endsWith('Request: list files')).toBe(true)
  })
})
