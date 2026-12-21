import { describe, expect, it } from 'vitest'
import { formatCallTime, listSpeakerLabels } from './call-types'
import { parseClockToMs, parseDurationToMs, parseLongLocalDate } from './call-time-parse'
import { parseKrispTranscript } from './krisp-transcript-parse'
import { parseCaptionTranscript } from './caption-transcript-parse'
import { parsePlainTranscript } from './plain-transcript-parse'
import { isCallFileName, parseCallFile } from './parse-call-file'

const KRISP = `Slack meeting - December 15, 2026 7-04-36 PM
December 15, 2026 7:04:36 PM
1h 17m 38s


Speaker 1
0:17 - Something that might be processing the names.
Speaker 2
0:26 - Hello.
0:28 - Still me.
 wrapped tail of the line.
Speaker 1
1:17:31 - Bye.
`

describe('time parsers', () => {
  it('reads clock times', () => {
    expect(parseClockToMs('0:17')).toBe(17_000)
    expect(parseClockToMs('1:17:31')).toBe(4_651_000)
    expect(parseClockToMs('00:00:01.500')).toBe(1_500)
    expect(parseClockToMs('00:00:01,25')).toBe(1_250)
    expect(parseClockToMs('nope')).toBeNull()
  })
  it('reads Krisp lengths', () => {
    expect(parseDurationToMs('1h 17m 38s')).toBe(4_658_000)
    expect(parseDurationToMs('37m 34s')).toBe(2_254_000)
    expect(parseDurationToMs('hello')).toBeNull()
  })
  it('reads the Krisp start time as local time', () => {
    const iso = parseLongLocalDate('December 15, 2026 7:04:36 PM')
    expect(iso).not.toBeNull()
    const date = new Date(iso ?? '')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 11, 15, 19
    ])
    expect(parseLongLocalDate('December 1, 2026 12:05:00 AM')).toBe(
      new Date(2026, 11, 1, 0, 5).toISOString()
    )
  })
  it('formats call times', () => {
    expect(formatCallTime(17_000)).toBe('0:17')
    expect(formatCallTime(4_651_000)).toBe('1:17:31')
  })
})

describe('parseKrispTranscript', () => {
  it('reads the header, speakers, times and wrapped lines', () => {
    const parsed = parseKrispTranscript(KRISP)
    expect(parsed.title).toBe('Slack meeting - December 15, 2026 7-04-36 PM')
    expect(parsed.durationMs).toBe(4_658_000)
    expect(parsed.transcript.segments).toEqual([
      {
        speaker: 'Speaker 1',
        startMs: 17_000,
        text: 'Something that might be processing the names.'
      },
      { speaker: 'Speaker 2', startMs: 26_000, text: 'Hello.' },
      { speaker: 'Speaker 2', startMs: 28_000, text: 'Still me. wrapped tail of the line.' },
      { speaker: 'Speaker 1', startMs: 4_651_000, text: 'Bye.' }
    ])
    expect(listSpeakerLabels(parsed.transcript)).toEqual(['Speaker 1', 'Speaker 2'])
  })
})

describe('parseCaptionTranscript', () => {
  it('reads WebVTT voice tags and joins short cues', () => {
    const vtt = `WEBVTT

1
00:00:01.000 --> 00:00:02.000
<v Dan Smith>We drop Redis</v>

2
00:00:02.200 --> 00:00:03.000
<v Dan Smith>for now.</v>

3
00:00:05.000 --> 00:00:06.000
Alex: Agreed.
`
    expect(parseCaptionTranscript(vtt).transcript.segments).toEqual([
      { speaker: 'Dan Smith', startMs: 1_000, text: 'We drop Redis for now.' },
      { speaker: 'Alex', startMs: 5_000, text: 'Agreed.' }
    ])
  })
  it('reads SRT', () => {
    const srt = `1
00:00:01,000 --> 00:00:02,000
Hello there

2
00:01:00,000 --> 00:01:02,000
Second line
`
    const parsed = parseCallFile('call.srt', srt)
    expect(parsed.title).toBe('call')
    expect(parsed.transcript.segments.map((s) => [s.startMs, s.text])).toEqual([
      [1_000, 'Hello there'],
      [60_000, 'Second line']
    ])
  })
})

describe('parsePlainTranscript', () => {
  it('reads "Name: text" lines, times and a Markdown title', () => {
    const md = `# Weekly sync

[01:05] **Katrina**: Contract is signed.
Dan: I check the invoices
and send them Friday.

Some loose note.`
    const parsed = parsePlainTranscript(md, 'file')
    expect(parsed.title).toBe('Weekly sync')
    expect(parsed.transcript.segments).toEqual([
      { speaker: 'Katrina', startMs: 65_000, text: 'Contract is signed.' },
      { speaker: 'Dan', startMs: null, text: 'I check the invoices and send them Friday.' },
      { speaker: '', startMs: null, text: 'Some loose note.' }
    ])
  })
  it('does not take a URL for a speaker', () => {
    const parsed = parsePlainTranscript('https: //example.com is down', null)
    expect(parsed.transcript.segments[0].speaker).toBe('')
  })
})

describe('parseCallFile', () => {
  it('spots a Krisp file by its header even with a .txt name', () => {
    expect(parseCallFile('transcript.txt', KRISP).durationMs).toBe(4_658_000)
  })
  it('accepts only transcript file names', () => {
    expect(isCallFileName('a.VTT')).toBe(true)
    expect(isCallFileName('a.pdf')).toBe(false)
  })
})
