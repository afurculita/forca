import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  TerminalSendApprovalRequest,
  TerminalSendDecision
} from '../../../shared/fleet/tab-chat/terminal-send-approval'
import {
  TERMINAL_ASK_MS,
  TERMINAL_GUARD_MS,
  TerminalSendSkippedError,
  fleetTerminalSendHold,
  guardTerminalSends,
  setTerminalSendAsker
} from './terminal-send-gate'

const owner = { worktreeId: 'wt', tabId: 'tab' }
const cli = { inputSource: 'programmatic', inputKind: 'driving' }

function scriptedAsker(decisions: TerminalSendDecision[]): TerminalSendApprovalRequest[] {
  const asked: TerminalSendApprovalRequest[] = []
  setTerminalSendAsker(async (request) => {
    asked.push(request)
    return decisions.shift() ?? 'run'
  })
  return asked
}

afterEach(() => {
  setTerminalSendAsker(null)
  vi.useRealTimers()
})

describe('fleetTerminalSendHold', () => {
  it('lets sends to a terminal nobody handed over go at once', () => {
    scriptedAsker([])
    expect(fleetTerminalSendHold('term_free', { text: 'ls', enter: true }, cli)).toBeNull()
  })

  it('refuses to guard when no window can ask', () => {
    expect(() => guardTerminalSends('term_x', owner)).toThrow(/this computer/)
  })

  it('asks before an agent send, and Run lets it through', async () => {
    const asked = scriptedAsker(['run'])
    guardTerminalSends('term_a', owner)
    await fleetTerminalSendHold('term_a', { text: 'git status', enter: true }, cli)
    expect(asked).toEqual([
      expect.objectContaining({ worktreeId: 'wt', tabId: 'tab', text: 'git status', enter: true })
    ])
  })

  it('throws on Skip so nothing is written', async () => {
    scriptedAsker(['skip'])
    guardTerminalSends('term_b', owner)
    await expect(
      fleetTerminalSendHold('term_b', { text: 'rm -rf build', enter: true }, cli)
    ).rejects.toBeInstanceOf(TerminalSendSkippedError)
  })

  it('stops asking after Allow the rest, until the next hand-off', async () => {
    const asked = scriptedAsker(['allow-rest'])
    guardTerminalSends('term_c', owner)
    await fleetTerminalSendHold('term_c', { text: 'one', enter: true }, cli)
    expect(fleetTerminalSendHold('term_c', { text: 'two', enter: true }, cli)).toBeNull()
    expect(asked).toHaveLength(1)
    guardTerminalSends('term_c', owner)
    await fleetTerminalSendHold('term_c', { text: 'three', enter: true }, cli)
    expect(asked).toHaveLength(2)
  })

  it("never holds a person's typing, query replies or empty sends", () => {
    scriptedAsker([])
    guardTerminalSends('term_d', owner)
    expect(fleetTerminalSendHold('term_d', { text: 'ls' }, { inputSource: 'user' })).toBeNull()
    expect(
      fleetTerminalSendHold('term_d', { text: '\x1b[1;1R' }, { inputKind: 'query-reply' })
    ).toBeNull()
    expect(fleetTerminalSendHold('term_d', { enter: true }, cli)).toBeNull()
  })

  it('asks about sends to one terminal in order', async () => {
    const order: string[] = []
    let release: (() => void) | null = null
    setTerminalSendAsker(async (request) => {
      order.push(`ask ${request.text}`)
      if (request.text === 'first') {
        await new Promise<void>((resolve) => {
          release = resolve
        })
      }
      return 'run'
    })
    guardTerminalSends('term_e', owner)
    const first = fleetTerminalSendHold('term_e', { text: 'first' }, cli)
    const second = fleetTerminalSendHold('term_e', { text: 'second' }, cli)
    await vi.waitFor(() => expect(release).not.toBeNull())
    expect(order).toEqual(['ask first'])
    release!()
    await Promise.all([first, second])
    expect(order).toEqual(['ask first', 'ask second'])
  })

  it('gives up after five minutes without an answer', async () => {
    vi.useFakeTimers()
    setTerminalSendAsker(
      (_request, signal) =>
        new Promise((resolve) => signal.addEventListener('abort', () => resolve('skip')))
    )
    guardTerminalSends('term_f', owner)
    const hold = fleetTerminalSendHold('term_f', { text: 'make' }, cli)
    const outcome = expect(hold).rejects.toThrow(/did not answer/)
    await vi.advanceTimersByTimeAsync(TERMINAL_ASK_MS)
    await outcome
  })

  it('ends the hand-off after two hours', () => {
    vi.useFakeTimers()
    scriptedAsker([])
    guardTerminalSends('term_g', owner)
    vi.advanceTimersByTime(TERMINAL_GUARD_MS + 1)
    expect(fleetTerminalSendHold('term_g', { text: 'ls' }, cli)).toBeNull()
  })
})
