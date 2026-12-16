import { describe, expect, it } from 'vitest'
import type { ClaudeControlQuery } from '../../claude/sdk-transport/claude-agent-sdk-control-requests'
import { forcaClaudeSideQuestion } from './claude-side-question'

const missing = (subtype: string): Promise<never> => Promise.reject(new Error(`no ${subtype}`))

function ask(query: object) {
  const run = <T>(_subtype: string, invoke: (query: ClaudeControlQuery) => Promise<T>) =>
    invoke(query as ClaudeControlQuery)
  return forcaClaudeSideQuestion(run, missing)
}

describe('forcaClaudeSideQuestion', () => {
  it('returns the answer to a side question', async () => {
    const calls: unknown[] = []
    const query = {
      askSideQuestion: (question: string, options: unknown) => {
        calls.push([question, options])
        return Promise.resolve({ response: 'Recap', synthetic: false })
      }
    }
    await expect(ask(query)('What happened?')).resolves.toBe('Recap')
    expect(calls).toEqual([['What happened?', {}]])
  })

  it('rejects a placeholder or empty answer', async () => {
    await expect(
      ask({ askSideQuestion: () => Promise.resolve({ response: 'x', synthetic: true }) })('q')
    ).rejects.toThrow('no answer')
    await expect(ask({ askSideQuestion: () => Promise.resolve(null) })('q')).rejects.toThrow(
      'no answer'
    )
  })

  it('rejects when the SDK or relay has no side question', async () => {
    await expect(ask({})('q')).rejects.toThrow('no side_question')
  })
})
