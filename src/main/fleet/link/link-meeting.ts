import type { MeetingEvent } from '../../../shared/fleet/link-routing'
import { googleApi, parseGoogleJson } from '../../google/google-api-client'
import { CALENDAR } from '../../google/calendar/google-calendar-read'
import { EventsSchema, eventForMeeting, meetingCode } from './link-meeting-match'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "meetings"): the calendar event behind a Zoom
 * or Meet link, from the Google account connected in Orca (its default). Read only events from
 * three hours before to three hours after now, and only the fields this needs.
 */

const WINDOW_MS = 3 * 60 * 60 * 1000
const TIMEOUT_MS = 3000

function fakeEvent(): MeetingEvent | null | undefined {
  // E2E only: a made-up event, so the test needs no Google account.
  const fake = process.env.FORCA_MEETING_EVENT
  if (fake === undefined) {
    return undefined
  }
  try {
    const parsed: unknown = JSON.parse(fake)
    return parsed && typeof parsed === 'object' && 'title' in parsed
      ? {
          title: String(parsed.title),
          description: 'description' in parsed ? String(parsed.description) : '',
          notesUrl:
            'notesUrl' in parsed && typeof parsed.notesUrl === 'string' ? parsed.notesUrl : null
        }
      : null
  } catch {
    return null
  }
}

async function readMeetingEvent(code: string): Promise<MeetingEvent | null> {
  const api = await googleApi(undefined)
  const now = Date.now()
  const address = new URL(`${CALENDAR}/calendars/primary/events`)
  address.searchParams.set('timeMin', new Date(now - WINDOW_MS).toISOString())
  address.searchParams.set('timeMax', new Date(now + WINDOW_MS).toISOString())
  address.searchParams.set('singleEvents', 'true')
  address.searchParams.set('orderBy', 'startTime')
  address.searchParams.set('maxResults', '50')
  const events = await api.get('calendar', address.toString(), parseGoogleJson(EventsSchema))
  return eventForMeeting(events.items, code)
}

export async function findMeetingEvent(url: string): Promise<MeetingEvent | null> {
  const fake = fakeEvent()
  if (fake !== undefined) {
    return fake
  }
  const code = meetingCode(url)
  if (!code) {
    return null
  }
  try {
    return await Promise.race([
      readMeetingEvent(code),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS))
    ])
  } catch {
    // No Google account, no calendar access, or offline: the meeting just opens.
    return null
  }
}
