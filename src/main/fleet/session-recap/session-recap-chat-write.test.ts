import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseSessionRecapChatText } from '../../../shared/fleet/session-recap/session-recap-chat-row'
import type { SessionRecapCatchUpInput } from '../../../shared/fleet/session-recap/session-recap-types'

const config = vi.hoisted(() => ({ model: 'haiku' as string }))
vi.mock('./session-recap-store', () => ({
  readSessionRecapConfig: async () => ({ model: config.model, awayMinutes: 30 })
}))
vi.mock('../../bots/bot-chat-status-line', () => ({ writeInChat: vi.fn() }))

const { catchUpIntoChat } = await import('./session-recap-chat-write')

const INPUT: SessionRecapCatchUpInput = {
  sessionId: 'chat-1',
  events: 'events',
  facts: {
    files: [{ path: 'a.ts', added: 4, removed: 1, deleted: false, agents: [] }],
    added: 4,
    removed: 1,
    agents: [],
    now: null,
    working: false,
    partial: false,
    at: 2_000
  },
  since: 1_000,
  prompts: 3
}

describe('catchUpIntoChat', () => {
  beforeEach(() => {
    config.model = 'haiku'
  })

  it('writes the summary and the facts into the chat', async () => {
    const write = vi.fn()
    const answer = await catchUpIntoChat(
      INPUT,
      async () => ({
        headline: 'Fixed it',
        goal: 'Fix the login loop',
        done: ['One thing'],
        problems: ['A flaky test; still open']
      }),
      write
    )
    expect(answer).toMatchObject({ headline: 'Fixed it', done: ['One thing'] })
    expect(write).toHaveBeenCalledTimes(1)
    const [sessionId, text] = write.mock.calls[0]
    expect(sessionId).toBe('chat-1')
    expect(parseSessionRecapChatText(text)).toEqual({
      headline: 'Fixed it',
      goal: 'Fix the login loop',
      done: ['One thing'],
      problems: ['A flaky test; still open'],
      files: 1,
      added: 4,
      removed: 1,
      agents: 0,
      prompts: 3,
      since: 1_000
    })
  })

  it('marks a recap you asked for', async () => {
    config.model = 'off'
    const write = vi.fn()
    await catchUpIntoChat({ ...INPUT, asked: true }, vi.fn(), write)
    expect(parseSessionRecapChatText(write.mock.calls[0][1])?.asked).toBe(true)
  })

  it('writes the facts only when summaries are off, without asking a model', async () => {
    config.model = 'off'
    const write = vi.fn()
    const catchUp = vi.fn()
    expect(await catchUpIntoChat(INPUT, catchUp, write)).toBeNull()
    expect(catchUp).not.toHaveBeenCalled()
    expect(parseSessionRecapChatText(write.mock.calls[0][1])?.headline).toBeNull()
  })

  it('still writes the facts when the summary fails, then reports the error', async () => {
    const write = vi.fn()
    await expect(
      catchUpIntoChat(
        INPUT,
        async () => {
          throw new Error('no model')
        },
        write
      )
    ).rejects.toThrow('no model')
    expect(parseSessionRecapChatText(write.mock.calls[0][1])?.files).toBe(1)
  })
})
