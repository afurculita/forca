// Forca fork: asks SponsorBlock's public list for a video's sponsor and other segments
// (fleet/plans/youtube.md, step 4). Only the first 4 characters of the SHA-256 of the video id leave
// the machine, so the server never learns which video is playing. Fails quietly to no segments.
import { createHash } from 'node:crypto'
import {
  VIDEO_SEGMENT_CATEGORIES,
  parseVideoSegments,
  type VideoSegmentsReply
} from '../../../shared/fleet/video/video-segments'

const DEFAULT_BASE = 'https://sponsor.ajay.app'
const LOOKUP_TIMEOUT_MS = 8000
const MAX_KEPT = 200

/** Answers by video id for this run: reopening a video asks no one. */
const kept = new Map<string, VideoSegmentsReply>()

/** The e2e test points this at its own server. */
function lookupBase(): string {
  const override = process.env.FORCA_SPONSORBLOCK_URL
  return override && /^https?:\/\//.test(override) ? override.replace(/\/+$/, '') : DEFAULT_BASE
}

export function videoHashPrefix(videoId: string): string {
  return createHash('sha256').update(videoId).digest('hex').slice(0, 4)
}

export async function lookupVideoSegments(
  videoId: string,
  signal?: AbortSignal
): Promise<VideoSegmentsReply> {
  const known = kept.get(videoId)
  if (known) {
    return known
  }
  const categories = encodeURIComponent(JSON.stringify(VIDEO_SEGMENT_CATEGORIES))
  const url = `${lookupBase()}/api/skipSegments/${videoHashPrefix(videoId)}?categories=${categories}`
  const timeout = AbortSignal.timeout(LOOKUP_TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { accept: 'application/json' }
    })
    // 404 means no video with this hash prefix has segments.
    const reply: VideoSegmentsReply = {
      segments: response.ok ? parseVideoSegments(await response.json(), videoId) : []
    }
    if (response.ok || response.status === 404) {
      if (kept.size >= MAX_KEPT) {
        kept.delete(kept.keys().next().value ?? '')
      }
      kept.set(videoId, reply)
    }
    return reply
  } catch {
    return { segments: [] }
  }
}
