// Picks the right parser for a transcript file by its name and first lines.
import type { ParsedCall } from './call-types'
import { looksLikeCaptions, parseCaptionTranscript } from './caption-transcript-parse'
import { looksLikeKrispTranscript, parseKrispTranscript } from './krisp-transcript-parse'
import { parsePlainTranscript } from './plain-transcript-parse'

export const CALL_FILE_EXTENSIONS = ['.vtt', '.srt', '.txt', '.md'] as const

export function isCallFileName(fileName: string): boolean {
  const lower = fileName.toLowerCase()
  return CALL_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

export function parseCallFile(fileName: string, text: string): ParsedCall {
  const lower = fileName.toLowerCase()
  const baseTitle = fileName.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '') || null
  if (lower.endsWith('.vtt') || lower.endsWith('.srt') || looksLikeCaptions(text)) {
    const parsed = parseCaptionTranscript(text)
    return { ...parsed, title: parsed.title ?? baseTitle }
  }
  if (looksLikeKrispTranscript(text)) {
    return parseKrispTranscript(text)
  }
  return parsePlainTranscript(text, baseTitle)
}
