// Forca fork: video panel state per browser page (fleet/plans/youtube.md, steps 1 and 2): which
// pages are videos, the open panels and what they show, and where each video is playing.
import { create } from 'zustand'
import type { VideoLine, VideoSummary } from '../../../../shared/fleet/video/video-summary'
import type { VideoInfo } from './video-transcript'

export type VideoTab = 'summary' | 'transcript' | 'notes'
export type VideoDetail = 'short' | 'detailed'

/** `loading` while the page is read; `none` when the video has no transcript to read. */
export type VideoTranscript =
  | { state: 'loading' }
  | { state: 'none' }
  | { state: 'ready'; lines: VideoLine[] }

export type VideoSession = {
  videoId: string
  info: VideoInfo | null
  transcript: VideoTranscript
  summary: VideoSummary | null
  /** The summary came after the panel showed: its parts fade in. */
  summaryLate: boolean
  summarizing: boolean
  /** The last try to sum it up gave nothing; the panel says so and offers "Try again". */
  summaryFailed?: boolean
}

export const VIDEO_PANEL_MIN_WIDTH = 280
export const VIDEO_PANEL_MAX_WIDTH = 640
const WIDTH_KEY = 'forca.video.width'
const DEFAULT_WIDTH = 360

function readWidth(): number {
  try {
    const stored = Number(window.localStorage.getItem(WIDTH_KEY))
    return stored >= VIDEO_PANEL_MIN_WIDTH && stored <= VIDEO_PANEL_MAX_WIDTH
      ? stored
      : DEFAULT_WIDTH
  } catch {
    return DEFAULT_WIDTH
  }
}

type VideoState = {
  /** Browser page id -> the page shows a video player. */
  video: Record<string, true>
  /** Browser page id -> its open panel. */
  open: Record<string, VideoSession>
  /** Browser page id -> seconds played, while its panel is open. */
  time: Record<string, number>
  tab: VideoTab
  detail: VideoDetail
  width: number
  setVideo: (pageId: string, video: boolean) => void
  show: (pageId: string, session: VideoSession) => void
  hide: (pageId: string) => void
  update: (pageId: string, videoId: string, patch: Partial<VideoSession>) => void
  setTime: (pageId: string, seconds: number) => void
  setTab: (tab: VideoTab) => void
  setDetail: (detail: VideoDetail) => void
  setWidth: (width: number) => void
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) {
    return record
  }
  const next = { ...record }
  delete next[key]
  return next
}

export const useVideo = create<VideoState>((set) => ({
  video: {},
  open: {},
  time: {},
  tab: 'summary',
  detail: 'short',
  width: readWidth(),
  setVideo: (pageId, video) =>
    set((s) =>
      video === (s.video[pageId] === true)
        ? s
        : { video: video ? { ...s.video, [pageId]: true } : without(s.video, pageId) }
    ),
  show: (pageId, session) => set((s) => ({ open: { ...s.open, [pageId]: session } })),
  hide: (pageId) => set((s) => ({ open: without(s.open, pageId), time: without(s.time, pageId) })),
  // Only for the video still shown: a late answer for an older video changes nothing.
  update: (pageId, videoId, patch) =>
    set((s) => {
      const current = s.open[pageId]
      return current?.videoId === videoId
        ? { open: { ...s.open, [pageId]: { ...current, ...patch } } }
        : s
    }),
  setTime: (pageId, seconds) =>
    set((s) => (s.time[pageId] === seconds ? s : { time: { ...s.time, [pageId]: seconds } })),
  setTab: (tab) => set({ tab }),
  setDetail: (detail) => set({ detail }),
  setWidth: (width) => {
    const next = Math.round(Math.min(VIDEO_PANEL_MAX_WIDTH, Math.max(VIDEO_PANEL_MIN_WIDTH, width)))
    try {
      window.localStorage.setItem(WIDTH_KEY, String(next))
    } catch {
      // Storage full or off: the width still applies for this run.
    }
    set({ width: next })
  }
}))
