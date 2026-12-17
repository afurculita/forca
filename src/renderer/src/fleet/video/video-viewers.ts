// Forca fork: "What viewers say" (fleet/plans/youtube.md, step 5). Reads the comments loaded on
// the page (or loads the first ones when asked) and has Haiku sum them up. Kept for this run by
// video; a failed call is not retried by itself.
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type {
  VideoCommentsReply,
  VideoViewers
} from '../../../../shared/fleet/video/video-comments'
import { runInVideoPage } from './video-actions'
import {
  VIDEO_COMMENTS_LOAD_SCRIPT,
  VIDEO_COMMENTS_READ_SCRIPT,
  toComments
} from './video-comments-guest'
import { appLanguageName } from './video-languages'
import type { VideoInfo } from './video-transcript'

const READ_TIMEOUT_MS = 3000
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

/**
 * Sums up the page's comments. `load` scrolls to them first when too few are loaded (a click);
 * without it, too few comments leave the section waiting for that click.
 */
export async function sumUpViewers(pageId: string, info: VideoInfo, load: boolean): Promise<void> {
  const { set } = useVideoViewers.getState()
  const known = useVideoViewers.getState().byVideo[info.videoId]
  if (known && known.state !== 'none') {
    return
  }
  set(info.videoId, { state: 'reading' })
  const raw = await runInVideoPage(
    pageId,
    load ? VIDEO_COMMENTS_LOAD_SCRIPT : VIDEO_COMMENTS_READ_SCRIPT,
    load ? LOAD_TIMEOUT_MS : READ_TIMEOUT_MS
  )
  const comments = toComments(raw)
  if (comments.length < VIEWERS_MIN_COMMENTS) {
    set(info.videoId, load ? { state: 'none' } : null)
    return
  }
  const reply = await callRuntimeRpc<VideoCommentsReply>(
    { kind: 'local' },
    'fleetVideo.comments',
    { pageId, videoId: info.videoId, title: info.title, comments, language: appLanguageName() },
    { timeoutMs: CALL_TIMEOUT_MS }
  ).catch(() => null)
  const result = reply?.result ?? null
  set(
    info.videoId,
    result ? { state: 'ready', result, count: comments.length } : { state: 'failed' }
  )
}
