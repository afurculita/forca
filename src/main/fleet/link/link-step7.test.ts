import { describe, expect, it } from 'vitest'
import { eventForMeeting, meetingCode } from './link-meeting-match'
import { titleFromHtml } from './link-page-title'
import { looksSignedIn } from './link-profiles'

describe('link routing step 7 in main', () => {
  it('treats analytics and consent cookies as not signed in', () => {
    expect(looksSignedIn(['_ga', '_gid', 'OptanonConsent', '__cf_bm'])).toBe(false)
    expect(looksSignedIn(['_ga', 'session_id'])).toBe(true)
    expect(looksSignedIn([])).toBe(false)
  })

  it('reads a page title, with entities and spacing cleaned', () => {
    expect(titleFromHtml('<html><head><title>\n  Invoices &amp; bills </title>')).toBe(
      'Invoices & bills'
    )
    expect(titleFromHtml('<p>no title</p>')).toBeNull()
  })

  it('finds the meeting id in Zoom and Meet links', () => {
    expect(meetingCode('https://acme.zoom.us/j/12345678901?pwd=x')).toBe('12345678901')
    expect(meetingCode('https://meet.google.com/abc-defg-hij?authuser=0')).toBe('abc-defg-hij')
    expect(meetingCode('zoommtg://zoom.us/join?confno=98765432101')).toBe('98765432101')
    expect(meetingCode('https://example.com/j/12345678901')).toBeNull()
  })

  it('matches the event whose call holds the meeting id, and picks its notes doc', () => {
    const items = [
      {
        status: 'cancelled',
        summary: 'Old',
        hangoutLink: 'https://meet.google.com/abc-defg-hij',
        attachments: []
      },
      {
        summary: 'Payments sync',
        description: '<b>Agenda</b> Join: https://zoom.us/j/123 4567 8901',
        attachments: [
          { fileUrl: 'https://drive.google.com/file/x', mimeType: 'application/pdf' },
          {
            fileUrl: 'https://docs.google.com/document/d/notes',
            mimeType: 'application/vnd.google-apps.document'
          }
        ]
      }
    ]
    expect(eventForMeeting(items, '12345678901')).toEqual({
      title: 'Payments sync',
      description: 'Agenda Join: https://zoom.us/j/123 4567 8901',
      notesUrl: 'https://docs.google.com/document/d/notes'
    })
    expect(eventForMeeting(items, 'abc-defg-hij')).toBeNull()
  })
})
