import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import type { MeetingEvent } from '../../../shared/fleet/link-routing'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "meetings"): a meeting link's id, and the
 * calendar event that holds it, from Google Calendar's event list.
 */

const DESCRIPTION_CHARS = 500
const GOOGLE_DOC = 'application/vnd.google-apps.document'

export const EventsSchema = lazyZodSchema(() =>
  z.object({
    items: z
      .array(
        z.object({
          status: z.string().optional(),
          summary: z.string().optional(),
          description: z.string().optional(),
          location: z.string().optional(),
          hangoutLink: z.string().optional(),
          conferenceData: z
            .object({ entryPoints: z.array(z.object({ uri: z.string().optional() })).default([]) })
            .optional(),
          attachments: z
            .array(
              z.object({
                fileUrl: z.string().optional(),
                mimeType: z.string().optional()
              })
            )
            .default([])
        })
      )
      .default([])
  })
)

type CalendarItem = z.infer<typeof EventsSchema>['items'][number]

/** The meeting's id: Zoom's number (digits only) or Meet's `abc-defg-hij`. */
export function meetingCode(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol === 'zoommtg:') {
    return parsed.searchParams.get('confno')
  }
  if (parsed.hostname === 'meet.google.com') {
    return /^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\b/.exec(parsed.pathname)?.[1] ?? null
  }
  if (parsed.hostname === 'zoom.us' || parsed.hostname.endsWith('.zoom.us')) {
    return /^\/(?:j|w|my)\/(\d{9,12})\b/.exec(parsed.pathname)?.[1] ?? null
  }
  return null
}

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, DESCRIPTION_CHARS)
}

/** The first event whose call or text holds the meeting's id. */
export function eventForMeeting(items: readonly CalendarItem[], code: string): MeetingEvent | null {
  const digits = /^\d+$/.test(code)
  for (const item of items) {
    if (item.status === 'cancelled') {
      continue
    }
    const haystack = [
      item.hangoutLink,
      item.location,
      item.description,
      ...(item.conferenceData?.entryPoints ?? []).map((entry) => entry.uri)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    const text = digits ? haystack.replace(/[\s-]/g, '') : haystack
    if (!text.includes(code)) {
      continue
    }
    const notes =
      item.attachments.find((file) => file.mimeType === GOOGLE_DOC && file.fileUrl) ??
      item.attachments.find((file) => file.fileUrl)
    const notesUrl = notes?.fileUrl?.startsWith('https://') ? notes.fileUrl : null
    return {
      title: item.summary ?? '',
      description: plainText(item.description ?? ''),
      notesUrl
    }
  }
  return null
}
