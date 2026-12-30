// Forca fork: the calendar event behind a call, and the next events, from the Google account
// connected in Orca (fleet/plans/calls.md, phase 3). No account means no calendar, never an error.
import { googleApi } from '../../google/google-api-client'
import { listCalendarEvents } from '../../google/calendar/google-calendar-read'
import type { CalendarEventSummary } from '../../../shared/google/google-read-types'
import type { CallGuessEvent } from '../../../shared/fleet/calls/call-guess'

export type CallCalendarEvent = CallGuessEvent & { start: string; end: string }

const EARLY_MS = 15 * 60_000

/** "2026-11-03T09:00+00:00": the calendar reader takes minutes and an offset. */
function bound(ms: number): string {
  return `${new Date(ms).toISOString().slice(0, 16)}+00:00`
}

function toEvent(event: CalendarEventSummary): CallCalendarEvent {
  return {
    title: event.title,
    start: event.start,
    end: event.end,
    attendeeEmails: event.attendees.filter((guest) => !guest.self).map((guest) => guest.email)
  }
}

async function eventsBetween(fromMs: number, toMs: number): Promise<CalendarEventSummary[] | null> {
  try {
    const api = await googleApi(undefined)
    const view = await listCalendarEvents(api, {
      from: bound(fromMs),
      to: bound(toMs),
      now: Date.now()
    })
    return view.events.filter((event) => !event.allDay)
  } catch {
    return null
  }
}

/** The event that overlaps the call the most, or null (no account, no event, no start time). */
export async function calendarEventAt(
  startedAt: string | null,
  durationMs: number | null
): Promise<CallCalendarEvent | null> {
  const start = startedAt ? Date.parse(startedAt) : Number.NaN
  if (Number.isNaN(start)) {
    return null
  }
  const end = start + Math.max(durationMs ?? 0, 60_000)
  const events = await eventsBetween(start - EARLY_MS, end)
  let best: { event: CalendarEventSummary; overlap: number } | null = null
  for (const event of events ?? []) {
    const overlap =
      Math.min(end, Date.parse(event.end)) - Math.max(start, Date.parse(event.start) - EARLY_MS)
    if (overlap > 0 && (!best || overlap > best.overlap)) {
      best = { event, overlap }
    }
  }
  return best ? toEvent(best.event) : null
}

/** Events in the next hours; null when no Google account is connected or it cannot be read. */
export async function upcomingEvents(hours: number): Promise<CallCalendarEvent[] | null> {
  const now = Date.now()
  const events = await eventsBetween(now, now + hours * 3_600_000)
  return events?.map(toEvent) ?? null
}
