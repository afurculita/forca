// Forca fork: the video panel's transcript, ready before the panel opens (fleet/plans/
// essential-sites.md, step 8, FOR-402). Reading it from YouTube's own transcript panel takes
// 1.3–1.8 s (measured), so Forca reads it quietly a few seconds into a video and keeps the last 100
// videos' transcripts; the panel then shows them at once. One read per video at a time: the panel
// and the quiet read share it.
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
import { keptGet, keptPut } from '../kept/kept-db'

const MAX_KEPT = 100

function isLines(value: unknown): value is VideoLine[] {
  return (
    Array.isArray(value) &&
    value.every(
      (line) =>
        line !== null &&
        typeof line === 'object' &&
        'text' in line &&
        't' in line &&
        typeof line.t === 'number' &&
        typeof line.text === 'string'
    )
  )
}

export async function keptTranscript(videoId: string): Promise<VideoLine[] | null> {
  return (await keptGet('transcripts', videoId, isLines))?.value ?? null
}

const reading = new Map<string, Promise<VideoLine[]>>()

/**
 * The video's transcript: the kept one, else `read()` (once at a time per video), kept when it
 * has lines.
 */
export function transcriptFor(
  videoId: string,
  read: () => Promise<VideoLine[]>
): Promise<VideoLine[]> {
  const running = reading.get(videoId)
  if (running) {
    return running
  }
  const next = (async () => {
    const kept = await keptTranscript(videoId)
    if (kept && kept.length > 0) {
      return kept
    }
    const lines = await read()
    if (lines.length > 0) {
      void keptPut('transcripts', videoId, lines, MAX_KEPT)
    }
    return lines
  })().finally(() => reading.delete(videoId))
  reading.set(videoId, next)
  return next
}
