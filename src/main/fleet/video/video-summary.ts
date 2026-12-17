// Forca fork: the AI summary of a video (fleet/plans/youtube.md, step 2). Haiku reads the
// transcript and answers with a summary. A long video goes in two passes: notes on each part (run
// side by side, each on its own lane), then the summary over the notes. A reply that is not a
// summary gives null: the panel keeps its local parts.
import {
  buildVideoPartPrompt,
  buildVideoSummaryPrompt,
  compactLines,
  splitTranscript,
  VIDEO_MAX_PARTS,
  type VideoSummaryReply,
  type VideoSummaryRequest
} from '../../../shared/fleet/video/video-summary'
import { parseVideoSummary } from '../../../shared/fleet/video/video-summary-check'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function summarizeVideo(
  host: TabChatHost,
  request: VideoSummaryRequest,
  signal?: AbortSignal
): Promise<VideoSummaryReply> {
  const lane = `fleet-video-summary:${request.pageId}`
  const parts = splitTranscript(compactLines(request.lines))
  let body: { kind: 'transcript' | 'notes'; text: string }
  if (parts.length <= 1) {
    body = { kind: 'transcript', text: parts[0] ?? '' }
  } else {
    // Very long videos: an even spread of parts, so the whole video is covered.
    const step = parts.length / Math.min(parts.length, VIDEO_MAX_PARTS)
    const picked = Array.from(
      { length: Math.min(parts.length, VIDEO_MAX_PARTS) },
      (_, index) => parts[Math.floor(index * step)] ?? ''
    )
    const notes = await Promise.all(
      picked.map((part, index) =>
        runHaiku(
          host,
          `${lane}:part${index}`,
          buildVideoPartPrompt(request, part, index, picked.length),
          signal
        )
      )
    )
    body = { kind: 'notes', text: notes.map((note) => note.trim()).join('\n') }
  }
  const raw = await runHaiku(host, lane, buildVideoSummaryPrompt(request, body), signal)
  return { summary: parseVideoSummary(raw, request.lengthSeconds) }
}
