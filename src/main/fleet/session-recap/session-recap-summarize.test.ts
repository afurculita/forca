import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionRecapFacts } from '../../../shared/fleet/session-recap/session-recap-types'
import type * as RouteModuleNs from './session-recap-route'

type RouteModule = typeof RouteModuleNs

const route = vi.hoisted(() => ({ current: { kind: 'events' } as unknown }))
const store = vi.hoisted(() => ({
  saved: undefined as unknown,
  save: vi.fn((sessionId: string, facts: unknown, summary: unknown) =>
    Promise.resolve({ sessionId, facts, summary })
  )
}))

vi.mock('./session-recap-route', async (importOriginal) => ({
  ...(await importOriginal<RouteModule>()),
  sessionRecapRoute: () => route.current
}))
vi.mock('./session-recap-store', () => ({
  readSessionRecapConfig: () => Promise.resolve({ model: 'haiku', awayMinutes: 5 }),
  readSessionRecap: (sessionId: string) =>
    Promise.resolve({ sessionId, ...(store.saved ? { summary: store.saved } : {}) }),
  saveSessionRecapSummary: store.save
}))
vi.mock('../chat-naming/chat-retitle-from-recap', () => ({ prepareRecapRetitle: () => null }))

const { catchUpSession, summarizeSession } = await import('./session-recap-summarize')

const facts: SessionRecapFacts = {
  files: [],
  added: 0,
  removed: 0,
  agents: [],
  now: null,
  working: false,
  partial: false,
  at: 0
}
const host = { getAgentEnvironment: () => undefined }
const ANSWER =
  '{"headline":"Fixing the loop; next, run the tests.","goal":"Stop the loop","done":["Moved the check"],"problems":[]}'

beforeEach(() => {
  store.saved = undefined
  store.save.mockClear()
})

describe('summarizeSession on a Claude chat', () => {
  it("saves the chat's own answer, marked as written by the chat", async () => {
    const ask = vi.fn((_question: string) => Promise.resolve(ANSWER))
    route.current = { kind: 'chat', ask }
    const record = await summarizeSession(host, {
      sessionId: 's',
      events: 'TOOL Edit: a.ts',
      cursor: 'm9',
      facts
    })
    expect(ask.mock.calls[0][0]).toContain('Recap this conversation so far')
    expect(record.summary).toMatchObject({ headline: expect.any(String), model: 'chat' })
  })

  it('skips on a cold cache and keeps the saved summary', async () => {
    route.current = { kind: 'skip', reason: 'cache-cold' }
    store.saved = {
      headline: 'Old',
      done: [],
      now: null,
      needsYou: null,
      model: 'chat',
      at: 1,
      cursor: null
    }
    const record = await summarizeSession(host, {
      sessionId: 's',
      events: 'x',
      cursor: 'm9',
      facts
    })
    expect(record).toMatchObject({ skipped: 'cache-cold', summary: { headline: 'Old' } })
    expect(store.save).not.toHaveBeenCalled()
  })
})

describe('catchUpSession on a Claude chat', () => {
  it('reuses a summary written after you left when the cache is cold', async () => {
    route.current = { kind: 'skip', reason: 'cache-cold' }
    store.saved = {
      headline: 'New',
      goal: 'G',
      done: ['a'],
      now: null,
      needsYou: null,
      model: 'chat',
      at: 500,
      cursor: null
    }
    await expect(
      catchUpSession(host, { sessionId: 's', events: 'x', facts, since: 100 })
    ).resolves.toEqual({ headline: 'New', goal: 'G', done: ['a'], problems: [] })
    await expect(
      catchUpSession(host, { sessionId: 's', events: 'x', facts, since: 900 })
    ).resolves.toBeNull()
  })

  it('asks the chat what moved while you were away', async () => {
    const ask = vi.fn((_question: string) => Promise.resolve(ANSWER))
    route.current = { kind: 'chat', ask }
    const answer = await catchUpSession(host, {
      sessionId: 's',
      events: 'TOOL Edit',
      facts,
      since: 1
    })
    expect(ask.mock.calls[0][0]).toContain('The user stepped away and is coming back.')
    expect(answer).toMatchObject({ goal: 'Stop the loop', done: ['Moved the check'] })
  })
})
