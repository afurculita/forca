// WebVTT (.vtt) and SubRip (.srt) captions, as Zoom, Teams and most recorders export them.
// A speaker comes from a VTT voice tag (<v Name>) or a "Name: text" prefix.
import type { CallSegment, ParsedCall } from './call-types'
import { parseClockToMs } from './call-time-parse'

const CUE_TIME = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/
const VOICE_TAG = /^<v(?:\.[^\s>]+)*\s+([^>]+)>([\s\S]*?)(?:<\/v>)?$/
const NAME_PREFIX = /^([^:]{1,60}):\s+(.+)$/

export function parseCaptionTranscript(text: string): ParsedCall {
  const blocks = text
    .replace(/\r\n?/g, '\n')
    .replace(/^\uFEFF/, '')
    .split(/\n{2,}/)
  const segments: CallSegment[] = []
  let lastEndMs: number | null = null
  for (const block of blocks) {
    const lines = block.split('\n').filter((line) => line.trim())
    const timeIndex = lines.findIndex((line) => CUE_TIME.test(line))
    if (timeIndex === -1) {
      continue
    }
    const times = CUE_TIME.exec(lines[timeIndex])
    const startMs = times ? parseClockToMs(times[1]) : null
    const body = lines
      .slice(timeIndex + 1)
      .join(' ')
      .trim()
    if (!body) {
      continue
    }
    const { speaker, text: cueText } = splitSpeaker(body)
    const last = segments.at(-1)
    // Captions cut one sentence into short cues; join them back while the speaker stays the same.
    if (
      last &&
      last.speaker === speaker &&
      speaker &&
      lastEndMs !== null &&
      startMs !== null &&
      startMs - lastEndMs < 1500
    ) {
      last.text = `${last.text} ${cueText}`
    } else {
      segments.push({ speaker, startMs, text: cueText })
    }
    lastEndMs = times ? parseClockToMs(times[2]) : null
  }
  return { title: null, startedAt: null, durationMs: lastEndMs, transcript: { segments } }
}

function splitSpeaker(body: string): { speaker: string; text: string } {
  const voice = VOICE_TAG.exec(body)
  if (voice) {
    return { speaker: voice[1].trim(), text: stripTags(voice[2]) }
  }
  const plain = stripTags(body)
  const prefixed = NAME_PREFIX.exec(plain)
  if (prefixed && !/^\d/.test(prefixed[1])) {
    return { speaker: prefixed[1].trim(), text: prefixed[2].trim() }
  }
  return { speaker: '', text: plain }
}

function stripTags(text: string): string {
  return text.replace(/<[^>]+>/g, '').trim()
}

export function looksLikeCaptions(text: string): boolean {
  return /^\uFEFF?WEBVTT/.test(text) || /^\s*\d+\s*\n\s*[\d:,]+\s*-->/.test(text)
}
