import { describe, expect, it } from 'vitest'
import {
  breakMinutesFor,
  focusHoldsNotice,
  focusPhaseAt,
  focusPhaseLeftMs,
  focusPhaseProgress,
  formatFocusClock,
  newFocusSession,
  parseFocusHeldNotice,
  parseFocusSession
} from './focus-session'

const MIN = 60_000

function session(overrides: Partial<Parameters<typeof newFocusSession>[0]> = {}) {
  return newFocusSession({
    id: 's1',
    mood: 'deep',
    task: '  Fix popup e2e  ',
    minutes: 25,
    quietAgents: true,
    now: 1_000_000,
    ...overrides
  })
}

describe('focus session timer', () => {
  it('gives a 5 minute break after a short session and 10 after a long one', () => {
    expect(breakMinutesFor(25)).toBe(5)
    expect(breakMinutesFor(45)).toBe(9)
    expect(breakMinutesFor(50)).toBe(10)
    expect(breakMinutesFor(90)).toBe(10)
  })

  it('trims the task and keeps the length in range', () => {
    expect(session().task).toBe('Fix popup e2e')
    expect(session({ minutes: 0 }).minutes).toBe(1)
    expect(session({ minutes: 999 }).minutes).toBe(240)
  })

  it('moves from focus to break to over', () => {
    const s = session()
    expect(focusPhaseAt(s, s.startedAt)).toBe('focus')
    expect(focusPhaseAt(s, s.startedAt + 25 * MIN - 1)).toBe('focus')
    expect(focusPhaseAt(s, s.startedAt + 25 * MIN)).toBe('break')
    expect(focusPhaseAt(s, s.startedAt + 30 * MIN)).toBe('over')
  })

  it('counts time left and progress in the phase on now', () => {
    const s = session()
    expect(focusPhaseLeftMs(s, s.startedAt + 5 * MIN)).toBe(20 * MIN)
    expect(focusPhaseProgress(s, s.startedAt + 5 * MIN)).toBeCloseTo(0.2)
    expect(focusPhaseLeftMs(s, s.startedAt + 26 * MIN)).toBe(4 * MIN)
    expect(focusPhaseLeftMs(s, s.startedAt + 40 * MIN)).toBe(0)
    expect(focusPhaseProgress(s, s.startedAt + 40 * MIN)).toBe(1)
  })

  it('formats the clock, rounding up', () => {
    expect(formatFocusClock(25 * MIN)).toBe('25:00')
    expect(formatFocusClock(1500)).toBe('0:02')
    expect(formatFocusClock(0)).toBe('0:00')
    expect(formatFocusClock(65 * MIN + 9000)).toBe('1:05:09')
  })
})

describe('agent quiet', () => {
  const done = { source: 'agent-task-complete', needsInput: false }

  it('holds an agent finishing during the focus phase', () => {
    const s = session()
    expect(focusHoldsNotice(s, s.startedAt + MIN, done)).toBe(true)
    expect(
      focusHoldsNotice(s, s.startedAt + MIN, { source: 'terminal-bell', needsInput: false })
    ).toBe(true)
  })

  it('lets an agent asking you something through', () => {
    const s = session()
    expect(focusHoldsNotice(s, s.startedAt + MIN, { ...done, needsInput: true })).toBe(false)
  })

  it('holds nothing without a session, with agents on, in the break, or for a test notice', () => {
    const s = session()
    expect(focusHoldsNotice(null, 0, done)).toBe(false)
    expect(focusHoldsNotice(session({ quietAgents: false }), s.startedAt + MIN, done)).toBe(false)
    expect(focusHoldsNotice(s, s.startedAt + 26 * MIN, done)).toBe(false)
    expect(focusHoldsNotice(s, s.startedAt + MIN, { source: 'test', needsInput: false })).toBe(
      false
    )
  })
})

describe('stored values', () => {
  it('reads back a saved session and drops a broken one', () => {
    const s = session()
    expect(parseFocusSession(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(parseFocusSession({ ...s, mood: 'party' })).toBeNull()
    expect(parseFocusSession(null)).toBeNull()
  })

  it('reads back a held notice and drops a broken one', () => {
    const notice = { id: 'tab:1', at: 5, title: 'Chat', kind: 'done', paneKey: 'tab:1' }
    expect(parseFocusHeldNotice(notice)).toEqual(notice)
    expect(parseFocusHeldNotice({ ...notice, kind: 'loud' })).toBeNull()
  })
})
