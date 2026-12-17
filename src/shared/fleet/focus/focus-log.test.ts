import { describe, expect, it } from 'vitest'
import { newFocusSession } from './focus-session'
import {
  focusLogEntryFor,
  focusMsByMood,
  focusRibbonHours,
  focusSegmentsForDay,
  focusTotalMs,
  formatFocusDuration,
  lastFocusDays,
  parseFocusLogEntry,
  type FocusLogEntry
} from './focus-log'

const at = (hour: number, minute = 0, date = 17): number =>
  new Date(2026, 11, date, hour, minute).getTime()

function session(start: number, minutes = 25) {
  return newFocusSession({
    id: `s-${start}`,
    mood: 'write',
    task: 'plan',
    minutes,
    quietAgents: true,
    now: start
  })
}

describe('focus log', () => {
  it('keeps the real length of a session ended early, and skips one under a minute', () => {
    const running = session(at(10))
    expect(focusLogEntryFor(running, at(10, 12))?.focusMs).toBe(12 * 60_000)
    expect(focusLogEntryFor(running, at(11))?.focusMs).toBe(25 * 60_000)
    expect(focusLogEntryFor(running, at(10) + 30_000)).toBeNull()
  })

  it('draws a day from the log and the running session', () => {
    const entries: FocusLogEntry[] = [
      { id: 'a', mood: 'deep', task: '', startedAt: at(9), focusMs: 50 * 60_000 },
      { id: 'b', mood: 'learn', task: '', startedAt: at(23, 50, 16), focusMs: 30 * 60_000 }
    ]
    const segments = focusSegmentsForDay(entries, session(at(14)), at(14, 10), '2026-12-17')
    expect(segments.map((s) => [s.mood, (s.end - s.start) / 60_000])).toEqual([
      ['learn', 20],
      ['deep', 50],
      ['write', 10]
    ])
    expect(focusMsByMood(segments).deep).toBe(50 * 60_000)
    expect(formatFocusDuration(focusTotalMs(segments))).toBe('1h 20m')
    expect(focusRibbonHours(segments, '2026-12-17')).toEqual({ from: 0, to: 18 })
  })

  it('lists the last days and reads stored entries', () => {
    expect(lastFocusDays(at(12), 3)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17'])
    expect(formatFocusDuration(25 * 60_000)).toBe('25m')
    expect(
      parseFocusLogEntry({ id: 'a', mood: 'deep', task: '', startedAt: 1, focusMs: 2 })
    ).toEqual({ id: 'a', mood: 'deep', task: '', startedAt: 1, focusMs: 2 })
    expect(
      parseFocusLogEntry({ id: 'a', mood: 'nap', task: '', startedAt: 1, focusMs: 2 })
    ).toBeNull()
  })
})
