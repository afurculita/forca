// Forca fork: reads a video page for ✦ Ask (fleet/plans/youtube.md, step 3). The open panel's
// transcript when there is one; else the video is read from the page the same way the panel does.
import type { TabChatContext } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { runInVideoPage } from './video-actions'
import { buildVideoAskContext } from './video-ask-context'
import {
  VIDEO_CLOCK_SCRIPT,
  VIDEO_INFO_SCRIPT,
  VIDEO_TRANSCRIPT_SCRIPT
} from './video-guest-scripts'
import { useVideo } from './video-store'
import { toVideoInfo, toVideoLines } from './video-transcript'

const TRANSCRIPT_TIMEOUT_MS = 15_000

/**
 * ✦ Ask's context for a page that shows a video, or null for any other page. Uses the open
 * panel's transcript; with the panel closed, it reads the video from the page the same way.
 */
export async function readVideoAskContext(
  pageId: string,
  url: string
): Promise<TabChatContext | null> {
  const state = useVideo.getState()
  const session = state.open[pageId]
  if (!state.video[pageId] && !session) {
    return null
  }
  if (session?.info && session.transcript.state !== 'loading') {
    return buildVideoAskContext({
      info: session.info,
      lines: session.transcript.state === 'ready' ? session.transcript.lines : [],
      now: state.time[pageId] ?? 0,
      url
    })
  }
  const info = toVideoInfo(await runInVideoPage(pageId, VIDEO_INFO_SCRIPT, 3000))
  if (!info) {
    return null
  }
  const clock = await runInVideoPage(pageId, VIDEO_CLOCK_SCRIPT, 1000)
  const now = Array.isArray(clock) && typeof clock[0] === 'number' ? Math.floor(clock[0]) : 0
  const lines = info.hasCaptions
    ? toVideoLines(await runInVideoPage(pageId, VIDEO_TRANSCRIPT_SCRIPT, TRANSCRIPT_TIMEOUT_MS))
    : []
  return buildVideoAskContext({ info, lines, now, url })
}
