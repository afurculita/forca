// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgentSessionSlashCommand } from '../../../../shared/agent-session/agent-session-wire'
import { claudeAwayRecapAsk, useClaudeAwayRecap } from './use-claude-away-recap'

afterEach(cleanup)

const RECAP: AgentSessionSlashCommand[] = [
  { name: 'compact', kind: 'command' },
  { name: 'recap', kind: 'command' }
]

describe('claudeAwayRecapAsk', () => {
  it('sends /recap for a Claude chat whose CLI lists it', () => {
    const send = vi.fn()
    claudeAwayRecapAsk({ agent: 'claude', sessionCommands: RECAP, send })?.()
    expect(send).toHaveBeenCalledWith('/recap')
  })

  it('is null for other agents, older CLIs and an unread command list', () => {
    const send = vi.fn()
    expect(claudeAwayRecapAsk({ agent: 'codex', sessionCommands: RECAP, send })).toBeNull()
    expect(
      claudeAwayRecapAsk({
        agent: 'claude',
        sessionCommands: [{ name: 'compact', kind: 'command' }],
        send
      })
    ).toBeNull()
    expect(claudeAwayRecapAsk({ agent: 'claude', sessionCommands: undefined, send })).toBeNull()
  })
})

describe('useClaudeAwayRecap', () => {
  it('asks once per return, and only when Claude is idle', () => {
    const ask = vi.fn()
    const start: { awaySince: number | null; idle: boolean } = {
      awaySince: null,
      idle: true
    }
    const view = renderHook((props) => useClaudeAwayRecap({ ...props, ask }), {
      initialProps: start
    })
    expect(ask).not.toHaveBeenCalled()

    // Back while Claude still works: wait for the turn to end.
    view.rerender({ awaySince: 1_000, idle: false })
    expect(ask).not.toHaveBeenCalled()
    view.rerender({ awaySince: 1_000, idle: true })
    expect(ask).toHaveBeenCalledTimes(1)

    // Same return, Claude busy then idle again (its own /recap reply): no second ask.
    view.rerender({ awaySince: 1_000, idle: false })
    view.rerender({ awaySince: 1_000, idle: true })
    expect(ask).toHaveBeenCalledTimes(1)

    // A later return asks again.
    view.rerender({ awaySince: null, idle: true })
    view.rerender({ awaySince: 5_000, idle: true })
    expect(ask).toHaveBeenCalledTimes(2)
  })
})
