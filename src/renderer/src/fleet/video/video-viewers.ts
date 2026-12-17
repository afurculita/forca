// Forca fork: "What viewers say" (fleet/plans/youtube.md, step 5). On a click, loads the first
// comments and has Haiku sum them up. The answer is kept between runs by video and language, and
// shown by itself next time; nothing is sent without a click. A failed call is not retried.
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type {
  VideoCommentsReply,
  VideoViewers
} from '../../../../shared/fleet/video/video-comments'
import { runInVideoPage } from './video-actions'
import { VIDEO_COMMENTS_LOAD_SCRIPT, toComments } from './video-comments-guest'
import { appLanguageName } from './video-languages'
import { keepResult, savedResult } from './video-saved'
import type { VideoInfo } from './video-transcript'

const LOAD_TIMEOUT_MS = 15_000
const CALL_TIMEOUT_MS = 90_000
/** Fewer comments than this say too little to sum up. */
export const VIEWERS_MIN_COMMENTS = 5

export type ViewersState =
  | { state: 'reading' }
  | { state: 'ready'; result: VideoViewers; count: number }
  | { state: 'none' }
  | { state: 'failed' }

export const useVideoViewers = create<{
  byVideo: Record<string, ViewersState>
  set: (videoId: string, value: ViewersState | null) => void
}>((set) => ({
  byVideo: {},
  set: (videoId, value) =>
    set((state) => {
      const { [videoId]: _old, ...rest } = state.byVideo
      return { byVideo: value ? { ...rest, [videoId]: value } : rest }
    })
}))

type KeptViewers = { result: VideoViewers; count: number }

const keptKey = (videoId: string): string => `${videoId}:${appLanguageName()}`

function keptViewers(videoId: string): KeptViewers | null {
  const kept = savedResult('viewers', keptKey(videoId))
  if (!kept || typeof kept !== 'object') {
    return null
  }
  const { result, count } = kept as Partial<KeptViewers>
  return result && typeof result.overview === 'string' && Array.isArray(result.points)
    ? { result, count: typeof count === 'number' ? count : 0 }
    : null
}

/**
 * Sums up the page's comments. `load` is a click: it scrolls to the comments first when too few
 * are loaded, then asks the model. Without it, only a kept answer is shown.
 */
export async function sumUpViewers(pageId: string, info: VideoInfo, load: boolean): Promise<void> {
  const { set } = useVideoViewers.getState()
  const known = useVideoViewers.getState().byVideo[info.videoId]
  if (known && known.state !== 'none') {
    return
  }
  const kept = keptViewers(info.videoId)
  if (kept) {
    set(info.videoId, { state: 'ready', ...kept })
    return
  }
  if (!load) {
    return
  }
  set(info.videoId, { state: 'reading' })
  const comments = toComments(
    await runInVideoPage(pageId, VIDEO_COMMENTS_LOAD_SCRIPT, LOAD_TIMEOUT_MS)
  )
  if (comments.length < VIEWERS_MIN_COMMENTS) {
    set(info.videoId, { state: 'none' })
    return
  }
  const reply = await callRuntimeRpc<VideoCommentsReply>(
    { kind: 'local' },
    'fleetVideo.comments',
    { pageId, videoId: info.videoId, title: info.title, comments, language: appLanguageName() },
    { timeoutMs: CALL_TIMEOUT_MS }
  ).catch(() => null)
  const result = reply?.result ?? null
  if (result) {
    keepResult('viewers', keptKey(info.videoId), { result, count: comments.length })
  }
  set(
    info.videoId,
    result ? { state: 'ready', result, count: comments.length } : { state: 'failed' }
  )
}
