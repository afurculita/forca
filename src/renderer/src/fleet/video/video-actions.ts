// Forca fork: opening and closing a page's video panel (▶︎ in the URL field, ⌥R), reading the
// video, its AI summary, and jumping the video (fleet/plans/youtube.md, steps 1 and 2). Everything
// fails quietly: the panel shows what it could read, with no error walls and no retry buttons.
import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type {
  VideoLine,
  VideoSummary,
  VideoSummaryReply
} from '../../../../shared/fleet/video/video-summary'
import { readingPageInPane } from '../reading/reading-actions'
import {
  VIDEO_CHECK_SCRIPT,
  VIDEO_INFO_SCRIPT,
  VIDEO_TRANSCRIPT_SCRIPT,
  seekVideoScript
} from './video-guest-scripts'
import { appLanguageName } from './video-languages'
import { hideVideoSidebar, showVideoSidebar, videoSidebarShown } from './video-place'
import { keepSummary, savedSummary, useVideoNotes } from './video-saved'
import { useVideoSettings } from './video-settings'
import { useVideo } from './video-store'
import { toVideoInfo, toVideoLines, type VideoInfo } from './video-transcript'
import { keptTranscript, transcriptFor } from './video-transcript-kept'

const CHECK_TIMEOUT_MS = 3000
const TRANSCRIPT_TIMEOUT_MS = 20_000
const SUMMARY_TIMEOUT_MS = 180_000

export function runInVideoPage(
  pageId: string,
  script: string,
  timeoutMs: number
): Promise<unknown> {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return Promise.resolve(null)
  }
  return Promise.race([
    Promise.resolve()
      .then((): Promise<unknown> => webview.executeJavaScript(script))
      .catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs))
  ])
}

/** Asks the page whether it shows a video player; ▶︎ replaces 📖 when it does. */
export async function checkVideo(pageId: string): Promise<boolean> {
  const video = (await runInVideoPage(pageId, VIDEO_CHECK_SCRIPT, CHECK_TIMEOUT_MS)) === true
  useVideo.getState().setVideo(pageId, video)
  return video
}

/** Summaries being made, by video and language: opening the video again waits for the same call. */
const inFlight = new Map<string, Promise<VideoSummaryReply | null>>()

/**
 * The AI summary of a video in the app's language: a kept one, or a new one that is then kept.
 * `lane` names the model call; a new call on the same lane replaces the one before, so the panel,
 * the hover card and the playlist each use their own.
 */
export async function requestSummary(
  lane: string,
  info: VideoInfo,
  lines: VideoLine[]
): Promise<VideoSummary | null> {
  const language = appLanguageName()
  const kept = savedSummary(info.videoId, language)
  if (kept) {
    return kept
  }
  const key = `${info.videoId}:${language}`
  let call = inFlight.get(key)
  if (!call) {
    call = callRuntimeRpc<VideoSummaryReply>(
      { kind: 'local' },
      'fleetVideo.summarize',
      {
        pageId: lane,
        videoId: info.videoId,
        title: info.title,
        channel: info.channel,
        lengthSeconds: info.lengthSeconds,
        description: info.description.slice(0, 2000),
        chapters: info.chapters.slice(0, 200),
        lines: lines.slice(0, 20_000),
        language
      },
      { timeoutMs: SUMMARY_TIMEOUT_MS }
    )
      .catch(() => null)
      .finally(() => inFlight.delete(key))
    inFlight.set(key, call)
  }
  const summary = (await call)?.summary ?? null
  if (summary) {
    keepSummary(info.videoId, language, summary)
  }
  return summary
}

async function summarize(pageId: string, info: VideoInfo, lines: VideoLine[]): Promise<void> {
  const { update } = useVideo.getState()
  update(pageId, info.videoId, { summarizing: true, summaryFailed: false })
  const summary = await requestSummary(pageId, info, lines)
  update(pageId, info.videoId, {
    summarizing: false,
    summaryFailed: !summary,
    ...(summary ? { summary } : {})
  })
}

/** "Try again" after a summary that failed: one more call, only on the person's click. */
export function retrySummary(pageId: string): void {
  const session = useVideo.getState().open[pageId]
  if (!session?.info || session.transcript.state !== 'ready' || session.summarizing) {
    return
  }
  void summarize(pageId, session.info, session.transcript.lines)
}

async function readLines(pageId: string): Promise<VideoLine[]> {
  return toVideoLines(await runInVideoPage(pageId, VIDEO_TRANSCRIPT_SCRIPT, TRANSCRIPT_TIMEOUT_MS))
}

/**
 * The quiet read a few seconds into a video (step 8, FOR-402): keeps its transcript so the panel
 * opens at once. Nothing when the page moved on, has no captions, or the transcript is kept.
 */
export async function readTranscriptAhead(pageId: string, videoId: string): Promise<void> {
  if ((await keptTranscript(videoId))?.length) {
    return
  }
  const info = toVideoInfo(await runInVideoPage(pageId, VIDEO_INFO_SCRIPT, CHECK_TIMEOUT_MS))
  if (info?.videoId !== videoId || !info.hasCaptions) {
    return
  }
  await transcriptFor(videoId, () => readLines(pageId))
}

/** Reads the video on the page into its panel: facts first, then the transcript, then the summary. */
async function loadVideo(pageId: string): Promise<void> {
  const info = toVideoInfo(await runInVideoPage(pageId, VIDEO_INFO_SCRIPT, CHECK_TIMEOUT_MS))
  const state = useVideo.getState()
  if (!info || !state.open[pageId]) {
    return
  }
  // Settings › Video can turn the AI parts off: then no summary is shown or made.
  const ai = useVideoSettings.getState().ai
  const kept = ai ? savedSummary(info.videoId, appLanguageName()) : null
  state.show(pageId, {
    videoId: info.videoId,
    info,
    transcript: { state: 'loading' },
    summary: kept,
    summaryLate: false,
    summarizing: false
  })
  // Notes from the video's file (the localStorage copy shows until it arrives).
  void useVideoNotes.getState().loadFile(info.videoId)
  const lines = info.hasCaptions ? await transcriptFor(info.videoId, () => readLines(pageId)) : []
  const { update } = useVideo.getState()
  update(pageId, info.videoId, {
    transcript: lines.length > 0 ? { state: 'ready', lines } : { state: 'none' },
    summaryLate: true
  })
  if (
    ai &&
    lines.length > 0 &&
    !kept &&
    useVideo.getState().open[pageId]?.videoId === info.videoId
  ) {
    await summarize(pageId, info, lines)
  }
}

/** Turning the AI parts back on fills open panels: a kept summary, or a new one. */
useVideoSettings.subscribe((settings, before) => {
  if (!settings.ai || before.ai) {
    return
  }
  for (const [pageId, session] of Object.entries(useVideo.getState().open)) {
    const { info, transcript } = session
    if (!info || transcript.state !== 'ready' || session.summary || session.summarizing) {
      continue
    }
    const kept = savedSummary(info.videoId, appLanguageName())
    if (kept) {
      useVideo.getState().update(pageId, info.videoId, { summary: kept })
    } else {
      void summarize(pageId, info, transcript.lines)
    }
  }
})

export function openVideo(pageId: string, videoId: string): void {
  useVideo.getState().show(pageId, {
    videoId,
    info: null,
    transcript: { state: 'loading' },
    summary: null,
    summaryLate: false,
    summarizing: false
  })
  void loadVideo(pageId)
}

export function closeVideo(pageId: string): void {
  useVideo.getState().hide(pageId)
}

/** The ▶︎ button of a page (and ⌥R). With the tools in the right sidebar, it shows or hides that tab. */
export function toggleVideoFor(pageId: string, videoId: string): void {
  if (useVideoSettings.getState().place === 'sidebar') {
    if (videoSidebarShown()) {
      hideVideoSidebar()
      return
    }
    if (!useVideo.getState().open[pageId]) {
      openVideo(pageId, videoId)
    }
    showVideoSidebar()
    return
  }
  if (useVideo.getState().open[pageId]) {
    closeVideo(pageId)
    return
  }
  openVideo(pageId, videoId)
}

/** ⌥R on a video page: its panel. False when the focused pane shows no video. */
export function toggleVideoMode(): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  const groupId = worktreeId ? state.activeGroupIdByWorktree[worktreeId] : undefined
  const pageId = worktreeId && groupId ? readingPageInPane(state, worktreeId, groupId) : null
  const video = pageId ? useVideo.getState() : null
  if (!pageId || !video || (!video.open[pageId] && !video.video[pageId])) {
    return false
  }
  toggleVideoFor(pageId, video.open[pageId]?.videoId ?? '')
  return true
}

/** Jumps the page's video to `seconds`; the panel follows at once. */
export function seekVideo(pageId: string, seconds: number): void {
  useVideo.getState().setTime(pageId, Math.max(0, Math.floor(seconds)))
  void runInVideoPage(pageId, seekVideoScript(seconds), CHECK_TIMEOUT_MS)
}
