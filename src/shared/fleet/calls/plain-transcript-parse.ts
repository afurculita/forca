// Any other text or Markdown transcript. Understands "Name: text" and "[12:34] Name: text"
// lines; anything else becomes one segment per paragraph with no speaker.
import type { CallSegment, ParsedCall } from './call-types'
import { parseClockToMs } from './call-time-parse'

const LINE =
  /^(?:\[?((?:\d+:)?\d{1,2}:\d{2})\]?\s*[-\u2013]?\s*)?(?:\*\*)?([^:*\n]{1,60}?)(?:\*\*)?:\s+(.+)$/

export function parsePlainTranscript(text: string, fallbackTitle: string | null): ParsedCall {
  const normalized = text.replace(/\r\n?/g, '\n')
  const heading = /^#\s+(.+)$/m.exec(normalized)
  const title = heading?.[1].trim() ?? fallbackTitle
  const body = normalized.replace(/^#\s+.+$/m, '')

  const segments: CallSegment[] = []
  for (const paragraph of body.split(/\n{2,}/)) {
    let paragraphSegment: CallSegment | null = null
    for (const raw of paragraph.split('\n')) {
      const line = raw.trim()
      if (!line) {
        continue
      }
      const match = LINE.exec(line)
      if (match && !/^https?$/i.test(match[2].trim())) {
        paragraphSegment = {
          speaker: match[2].trim(),
          startMs: match[1] ? parseClockToMs(match[1]) : null,
          text: match[3].trim()
        }
        segments.push(paragraphSegment)
      } else if (paragraphSegment) {
        // A wrapped line continues the segment this paragraph started.
        paragraphSegment.text = `${paragraphSegment.text} ${line}`
      } else {
        paragraphSegment = { speaker: '', startMs: null, text: line }
        segments.push(paragraphSegment)
      }
    }
  }
  return { title, startedAt: null, durationMs: null, transcript: { segments } }
}
