// Krisp's transcript.txt: title, start time, length, then speaker lines each followed by
// "m:ss - text" lines. A line with no time stamp that is not a speaker continues the last line.
import type { CallSegment, ParsedCall } from './call-types'
import { parseClockToMs, parseDurationToMs, parseLongLocalDate } from './call-time-parse'

const TIMED_LINE = /^((?:\d+:)?\d{1,2}:\d{2}) - (.*)$/

export function parseKrispTranscript(text: string): ParsedCall {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const title = lines[0]?.trim() || null
  const startedAt = lines[1] ? parseLongLocalDate(lines[1]) : null
  const durationMs = lines[2] ? parseDurationToMs(lines[2]) : null
  const bodyStart = startedAt || durationMs !== null ? 3 : 1

  const segments: CallSegment[] = []
  let speaker = ''
  for (let i = bodyStart; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) {
      continue
    }
    const timed = TIMED_LINE.exec(line)
    if (timed) {
      segments.push({ speaker, startMs: parseClockToMs(timed[1]), text: timed[2].trim() })
      continue
    }
    if (TIMED_LINE.test(nextNonEmpty(lines, i + 1))) {
      speaker = line
      continue
    }
    const last = segments.at(-1)
    if (last) {
      last.text = `${last.text} ${line}`.trim()
    } else {
      segments.push({ speaker, startMs: null, text: line })
    }
  }
  return { title, startedAt, durationMs, transcript: { segments } }
}

function nextNonEmpty(lines: string[], from: number): string {
  for (let i = from; i < lines.length; i++) {
    const line = lines[i].trim()
    if (line) {
      return line
    }
  }
  return ''
}

/** True when the text starts like a Krisp transcript (title, date, length). */
export function looksLikeKrispTranscript(text: string): boolean {
  const lines = text.replace(/\r\n?/g, '\n').split('\n', 3)
  return Boolean(
    lines[1] && parseLongLocalDate(lines[1]) && lines[2] && parseDurationToMs(lines[2])
  )
}
