// Forca fork: "Find a moment" (fleet/plans/youtube.md, step 3). Haiku answers a question about a
// video with the moments that answer it. A long transcript is asked in parts, side by side, each
// on its own lane; the best moments of all parts win. No usable reply gives null.
import { splitTranscript, VIDEO_MAX_PARTS } from '../../../shared/fleet/video/video-summary'
import {
  buildVideoMomentsPrompt,
  mergeVideoMoments,
  parseVideoMoments,
  type VideoMomentsReply,
  type VideoMomentsRequest
} from '../../../shared/fleet/video/video-moments'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function findVideoMoments(
  host: TabChatHost,
  request: VideoMomentsRequest,
  signal?: AbortSignal
): Promise<VideoMomentsReply> {
  // Bigger parts than the summary's: fewer calls, and a question needs the words, not notes.
  const parts = splitTranscript(request.lines).slice(0, VIDEO_MAX_PARTS * 2)
  const replies = await Promise.all(
    parts.map((part, index) =>
      runHaiku(
        host,
        `fleet-video-moments:${request.pageId}:part${index}`,
        buildVideoMomentsPrompt(request, part, index, parts.length),
        signal
      )
        .then((raw) => parseVideoMoments(raw, request.lengthSeconds))
        .catch(() => null)
    )
  )
  return { result: mergeVideoMoments(replies) }
}
