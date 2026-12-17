// Forca fork: the focus log (fleet/plans/focus-tools.md, step 4). Each finished session keeps how
// long its focus time really ran, so the Focus page can draw the day as a ribbon by mood. Ending
// early keeps the real length. Local only, kept 30 days.
import {
  focusEndsAt,
  isFocusMood,
  isStoredRecord,
  type FocusMood,
  type FocusSession
} from './focus-session'

export type FocusLogEntry = {
  id: string
  mood: FocusMood
  task: string
  startedAt: number
  /** How long the focus time ran: the planned length, or less when ended early. */
  focusMs: number
}

export type FocusSegment = { start: number; end: number; mood: FocusMood }

/** Shorter than this is a session started by mistake: not logged. */
export const FOCUS_LOG_MIN_MS = 60_000
export const FOCUS_KEEP_DAYS = 30

/** The log entry for a session that ends (or moves on) at `now`; null when too short to keep. */
export function focusLogEntryFor(session: FocusSession, now: number): FocusLogEntry | null {
  const focusMs = Math.max(0, Math.min(now, focusEndsAt(session)) - session.startedAt)
  if (focusMs < FOCUS_LOG_MIN_MS) {
    return null
  }
  return {
    id: session.id,
    mood: session.mood,
    task: session.task,
    startedAt: session.startedAt,
    focusMs
  }
}

export function parseFocusLogEntry(value: unknown): FocusLogEntry | null {
  if (!isStoredRecord(value)) {
    return null
  }
  const { id, mood, task, startedAt, focusMs } = value
  if (
    typeof id !== 'string' ||
    !isFocusMood(mood) ||
    typeof task !== 'string' ||
    typeof startedAt !== 'number' ||
    typeof focusMs !== 'number' ||
    !Number.isFinite(startedAt) ||
    !Number.isFinite(focusMs) ||
    focusMs < 0
  ) {
    return null
  }
  return { id, mood, task, startedAt, focusMs }
}

/** Local midnight of a day key like "2026-12-17". */
export function focusDayStart(day: string): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(year, month - 1, date).getTime()
}

/** The day keys of the last `count` days, oldest first, ending today. */
export function lastFocusDays(now: number, count: number): string[] {
  const today = new Date(now)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (count - 1 - index)
    )
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  })
}

/**
 * The focus time inside one day: logged sessions plus the running one (up to now), cut at the
 * day's edges, in start order.
 */
export function focusSegmentsForDay(
  entries: readonly FocusLogEntry[],
  running: FocusSession | null,
  now: number,
  day: string
): FocusSegment[] {
  const from = focusDayStart(day)
  const to = new Date(from).setDate(new Date(from).getDate() + 1)
  const all: FocusSegment[] = entries.map((entry) => ({
    start: entry.startedAt,
    end: entry.startedAt + entry.focusMs,
    mood: entry.mood
  }))
  if (running && !entries.some((entry) => entry.id === running.id)) {
    all.push({
      start: running.startedAt,
      end: Math.max(running.startedAt, Math.min(now, focusEndsAt(running))),
      mood: running.mood
    })
  }
  return all
    .map((segment) => ({
      ...segment,
      start: Math.max(segment.start, from),
      end: Math.min(segment.end, to)
    }))
    .filter((segment) => segment.end > segment.start)
    .sort((a, b) => a.start - b.start)
}

export function focusMsByMood(segments: readonly FocusSegment[]): Record<FocusMood, number> {
  const out: Record<FocusMood, number> = { deep: 0, write: 0, review: 0, learn: 0 }
  for (const segment of segments) {
    out[segment.mood] += segment.end - segment.start
  }
  return out
}

export function focusTotalMs(segments: readonly FocusSegment[]): number {
  return segments.reduce((sum, segment) => sum + segment.end - segment.start, 0)
}

/** The hours the ribbon spans: at least 9:00 to 18:00, wider when sessions ran outside it. */
export function focusRibbonHours(
  segments: readonly FocusSegment[],
  day: string
): { from: number; to: number } {
  const start = focusDayStart(day)
  const hours = segments.flatMap((segment) => [
    (segment.start - start) / 3_600_000,
    (segment.end - start) / 3_600_000
  ])
  return {
    from: Math.max(0, Math.min(9, ...hours.map((hour) => Math.floor(hour)))),
    to: Math.min(24, Math.max(18, ...hours.map((hour) => Math.ceil(hour))))
  }
}

/** "3h 20m", "25m", "0m". */
export function formatFocusDuration(ms: number): string {
  const minutes = Math.round(Math.max(0, ms) / 60_000)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) {
    return `${rest}m`
  }
  return `${hours}h ${String(rest).padStart(2, '0')}m`
}
