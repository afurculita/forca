import { describe, expect, it, vi } from 'vitest'
import {
  promptCacheState,
  sessionRecapRoute,
  SessionRecapNotRunningError,
  type SessionRecapRouteHost
} from './session-recap-route'

const NOW = 1_000_000
const warm = { requestedAt: NOW - 60_000, ttlMs: 300_000, contextTokens: 50_000 }

function host(over: Partial<SessionRecapRouteHost> = {}): SessionRecapRouteHost {
  return {
    provider: () => 'claude',
    cacheClock: () => warm,
    askSideQuestion: vi.fn(() => Promise.resolve('{"headline":"H"}')),
    ...over
  }
}

describe('promptCacheState', () => {
  it('is warm inside the cache life, less a margin', () => {
    expect(promptCacheState(warm, NOW)).toBeNull()
    expect(promptCacheState(warm, NOW + 230_000)).toBe('cache-cold')
    expect(promptCacheState(null, NOW)).toBe('cache-unknown')
  })
})

describe('sessionRecapRoute', () => {
  it('asks a Claude chat with a warm cache', async () => {
    const live = host()
    const route = sessionRecapRoute('s', live, NOW)
    expect(route.kind).toBe('chat')
    if (route.kind === 'chat') {
      await expect(route.ask('q')).resolves.toBe('{"headline":"H"}')
    }
    expect(live.askSideQuestion).toHaveBeenCalledWith('s', 'q', undefined)
  })

  it('skips a Claude chat whose cache went cold, or whose agent stopped', () => {
    expect(sessionRecapRoute('s', host(), NOW + 600_000)).toEqual({
      kind: 'skip',
      reason: 'cache-cold'
    })
    expect(sessionRecapRoute('s', host({ cacheClock: () => null }), NOW)).toEqual({
      kind: 'skip',
      reason: 'cache-unknown'
    })
  })

  it('reports an agent that stopped after the check', async () => {
    const route = sessionRecapRoute('s', host({ askSideQuestion: () => null }), NOW)
    if (route.kind !== 'chat') {
      throw new Error('expected chat')
    }
    await expect(route.ask('q')).rejects.toBeInstanceOf(SessionRecapNotRunningError)
  })

  it('leaves other agents and a missing host on the events recap', () => {
    expect(sessionRecapRoute('s', host({ provider: () => 'codex' }), NOW)).toEqual({
      kind: 'events'
    })
    expect(sessionRecapRoute('s', null, NOW)).toEqual({ kind: 'events' })
  })
})
