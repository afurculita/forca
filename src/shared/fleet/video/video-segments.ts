// Forca fork: sponsor and other segments of a video from SponsorBlock's public list
// (fleet/plans/youtube.md, step 4). Pure: the lookup is in main, the skipping in the page.

/** SponsorBlock's skip categories, in the order Settings › Video lists them. */
export const VIDEO_SEGMENT_CATEGORIES = [
  'sponsor',
  'selfpromo',
  'interaction',
  'intro',
  'outro',
  'preview',
  'filler',
  'music_offtopic'
] as const

export type VideoSegmentCategory = (typeof VIDEO_SEGMENT_CATEGORIES)[number]

export type VideoSegment = {
  /** SponsorBlock's id for the segment: Undo lets this one play. */
  id: string
  category: VideoSegmentCategory
  start: number
  end: number
}

export type VideoSegmentsReply = { segments: VideoSegment[] }

/** Most segments one video can bring; real videos have a handful. */
export const VIDEO_MAX_SEGMENTS = 60

/** Segments shorter than this are not worth a jump. */
const MIN_SEGMENT_SECONDS = 1

function isCategory(value: unknown): value is VideoSegmentCategory {
  return (
    typeof value === 'string' && (VIDEO_SEGMENT_CATEGORIES as readonly string[]).includes(value)
  )
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/**
 * The skip segments of `videoId` from SponsorBlock's hash-prefix reply, which lists every video
 * whose hash starts the same way. Bad rows are dropped; the rest are sorted by start.
 */
export function parseVideoSegments(raw: unknown, videoId: string): VideoSegment[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const video = raw.map(asRecord).find((entry) => entry?.videoID === videoId)
  const rows = Array.isArray(video?.segments) ? video.segments : []
  const segments: VideoSegment[] = []
  for (const row of rows.map(asRecord)) {
    const span = Array.isArray(row?.segment) ? row.segment : []
    const [start, end] = span
    if (
      !row ||
      row.actionType !== 'skip' ||
      !isCategory(row.category) ||
      typeof row.UUID !== 'string' ||
      typeof start !== 'number' ||
      typeof end !== 'number' ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end - start < MIN_SEGMENT_SECONDS
    ) {
      continue
    }
    segments.push({ id: row.UUID.slice(0, 80), category: row.category, start, end })
  }
  return segments.sort((a, b) => a.start - b.start).slice(0, VIDEO_MAX_SEGMENTS)
}
