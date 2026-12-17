// Forca fork: the video panel's translated lines and "What viewers say" (fleet/plans/youtube.md,
// step 5), and the playlist summary (step 6). Haiku on this host with the user's Claude sign-in,
// one lane per page and kind: a new call for the same page replaces the one before. A bad reply
// gives null.
import {
  buildVideoCommentsPrompt,
  parseVideoViewers,
  type VideoCommentsReply,
  type VideoCommentsRequest
} from '../../../shared/fleet/video/video-comments'
import {
  buildVideoTranslatePrompt,
  parseVideoTranslation,
  type VideoTranslateReply,
  type VideoTranslateRequest
} from '../../../shared/fleet/video/video-translate'
import {
  buildVideoPlaylistPrompt,
  parseVideoPlaylist,
  type VideoPlaylistReply,
  type VideoPlaylistRequest
} from '../../../shared/fleet/video/video-playlist'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function translateVideoLines(
  host: TabChatHost,
  request: VideoTranslateRequest,
  signal?: AbortSignal
): Promise<VideoTranslateReply> {
  try {
    const raw = await runHaiku(
      host,
      `fleet-video-translate:${request.pageId}`,
      buildVideoTranslatePrompt(request),
      signal
    )
    return { texts: parseVideoTranslation(raw, request.lines.length) }
  } catch {
    return { texts: null }
  }
}

export async function sumUpVideoComments(
  host: TabChatHost,
  request: VideoCommentsRequest,
  signal?: AbortSignal
): Promise<VideoCommentsReply> {
  try {
    const raw = await runHaiku(
      host,
      `fleet-video-comments:${request.pageId}`,
      buildVideoCommentsPrompt(request),
      signal
    )
    return { result: parseVideoViewers(raw) }
  } catch {
    return { result: null }
  }
}

export async function sumUpVideoPlaylist(
  host: TabChatHost,
  request: VideoPlaylistRequest,
  signal?: AbortSignal
): Promise<VideoPlaylistReply> {
  try {
    const raw = await runHaiku(
      host,
      `fleet-video-playlist:${request.pageId}`,
      buildVideoPlaylistPrompt(request),
      signal
    )
    return {
      result: parseVideoPlaylist(
        raw,
        request.videos.map((video) => video.videoId)
      )
    }
  } catch {
    return { result: null }
  }
}
