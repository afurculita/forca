import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { holdAgentNoticeForFocus } from './focus-hold'
import { useFocus } from './focus-store'

describe('holdAgentNoticeForFocus', () => {
  beforeAll(() => {
    // Every window has localStorage; the store merges with what is stored there.
    const items = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value)
    })
  })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-16T20:00:00Z'))
    useFocus.getState().end()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('delivers as usual when no session runs', () => {
    expect(holdAgentNoticeForFocus({ source: 'agent-task-complete', agentState: 'done' })).toBe(
      false
    )
    expect(useFocus.getState().held).toEqual({})
  })

  it('holds a finished agent as one line per pane, newest wins', () => {
    useFocus
      .getState()
      .start({
        mood: 'deep',
        minutes: 25,
        task: '',
        quietAgents: true,
        blockSites: false,
        locked: false
      })
    const now = new Date('2026-12-16T20:01:00Z').getTime()
    const base = {
      source: 'agent-task-complete' as const,
      agentState: 'done' as const,
      worktreeId: 'repo::wt',
      paneKey: 'tab-1:leaf-1',
      terminalTitle: 'Reading mode'
    }
    expect(holdAgentNoticeForFocus(base, now)).toBe(true)
    expect(holdAgentNoticeForFocus({ ...base, agentTurnOutcome: 'failure' }, now + 1)).toBe(true)
    const held = Object.values(useFocus.getState().held)
    expect(held).toHaveLength(1)
    expect(held[0]).toMatchObject({
      title: 'Reading mode',
      kind: 'failed',
      paneKey: 'tab-1:leaf-1'
    })
  })

  it('leaves a notice Settings turn off alone (bells are off by default)', () => {
    useFocus
      .getState()
      .start({
        mood: 'deep',
        minutes: 25,
        task: '',
        quietAgents: true,
        blockSites: false,
        locked: false
      })
    expect(holdAgentNoticeForFocus({ source: 'terminal-bell', paneKey: 'tab-1:leaf-1' })).toBe(
      false
    )
    expect(useFocus.getState().held).toEqual({})
  })

  it('lets a waiting agent through', () => {
    useFocus
      .getState()
      .start({
        mood: 'deep',
        minutes: 25,
        task: '',
        quietAgents: true,
        blockSites: false,
        locked: false
      })
    expect(holdAgentNoticeForFocus({ source: 'agent-task-complete', agentState: 'waiting' })).toBe(
      false
    )
    expect(
      holdAgentNoticeForFocus({
        source: 'agent-task-complete',
        agentState: 'done',
        agentPendingPrompt: { question: 'Which one?' }
      })
    ).toBe(false)
  })
})
