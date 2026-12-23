// Forca fork: runs the watching tools on YouTube pages (fleet/plans/youtube.md, step 4). Each page
// gets the in-page helper with its segments to skip, its channel's speed and Focus; every second
// Forca collects skips (a note with Undo) and speed changes (remembered for the channel).
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { create } from 'zustand'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import type {
  VideoSegment,
  VideoSegmentCategory,
  VideoSegmentsReply
} from '../../../../shared/fleet/video/video-segments'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { readTranscriptAhead, runInVideoPage } from './video-actions'
import { VIDEO_INFO_SCRIPT } from './video-guest-scripts'
import { useCalmNow } from '../focus/calm-store'
import { useVideoSettings } from './video-settings'
import { useVideo } from './video-store'
import { toVideoInfo } from './video-transcript'
import {
  VIDEO_FOCUS_CSS,
  VIDEO_WATCH_POLL_SCRIPT,
  playSegmentScript,
  videoWatchScript,
  type VideoWatchEvent
} from './video-watch-script'

const POLL_MS = 1000
const SCRIPT_TIMEOUT_MS = 3000
const INFO_TRIES = 5
const INFO_RETRY_MS = 700
const TOAST_MS = 6000

/** Browser page id -> the segments of the video it shows, for the panel's timeline. */
export const useVideoSegments = create<{
  byPage: Record<string, { videoId: string; segments: VideoSegment[] }>
  set: (pageId: string, videoId: string, segments: VideoSegment[]) => void
}>((set) => ({
  byPage: {},
  set: (pageId, videoId, segments) =>
    set((state) => ({ byPage: { ...state.byPage, [pageId]: { videoId, segments } } }))
}))

export function segmentLabel(t: Translate, category: VideoSegmentCategory): string {
  switch (category) {
    case 'sponsor':
      return t('fleet.video.segment.sponsor', 'Sponsor')
    case 'selfpromo':
      return t('fleet.video.segment.selfpromo', 'Self-promotion')
    case 'interaction':
      return t('fleet.video.segment.interaction', 'Reminder to subscribe')
    case 'intro':
      return t('fleet.video.segment.intro', 'Intro')
    case 'outro':
      return t('fleet.video.segment.outro', 'End credits')
    case 'preview':
      return t('fleet.video.segment.preview', 'Preview or recap')
    case 'filler':
      return t('fleet.video.segment.filler', 'Tangent')
    case 'music_offtopic':
      return t('fleet.video.segment.musicOfftopic', 'Non-music part')
  }
}

const lookups = new Map<string, Promise<VideoSegment[]>>()

function lookupSegments(videoId: string): Promise<VideoSegment[]> {
  let call = lookups.get(videoId)
  if (!call) {
    call = callRuntimeRpc<VideoSegmentsReply>(
      { kind: 'local' },
      'fleetVideo.segments',
      { videoId },
      { timeoutMs: 10_000 }
    )
      .then((reply) => reply.segments)
      .catch(() => {
        lookups.delete(videoId)
        return []
      })
    lookups.set(videoId, call)
  }
  return call
}

/** The video's channel, once the player holds this video. '' when it cannot be read. */
async function readChannel(pageId: string, videoId: string): Promise<string> {
  const open = useVideo.getState().open[pageId]
  if (open?.videoId === videoId && open.info) {
    return open.info.channel
  }
  for (let attempt = 0; attempt < INFO_TRIES; attempt += 1) {
    const info = toVideoInfo(await runInVideoPage(pageId, VIDEO_INFO_SCRIPT, SCRIPT_TIMEOUT_MS))
    if (info?.videoId === videoId) {
      return info.channel
    }
    await new Promise((resolve) => setTimeout(resolve, INFO_RETRY_MS))
  }
  return ''
}

/** Watch this segment after all: it plays from its start and is not skipped again. */
export function playSegment(pageId: string, segment: VideoSegment): void {
  useVideo.getState().setTime(pageId, Math.floor(segment.start))
  void runInVideoPage(pageId, playSegmentScript(segment), SCRIPT_TIMEOUT_MS)
}

function showSkipped(pageId: string, segment: VideoSegment): void {
  toast(
    translate('fleet.video.skipped', 'Skipped: {{what}} · {{time}}', {
      what: segmentLabel(translate, segment.category),
      time: formatVideoTime(segment.end - segment.start)
    }),
    {
      id: `video-skip-${pageId}`,
      duration: TOAST_MS,
      action: {
        label: translate('fleet.video.undoSkip', 'Undo'),
        onClick: () => playSegment(pageId, segment)
      }
    }
  )
}

const READ_AHEAD_AFTER_MS = [8_000, 40_000]

function isYouTube(url: string): boolean {
  try {
    const host = new URL(url).hostname
    return host === 'youtube.com' || host.endsWith('.youtube.com')
  } catch {
    return false
  }
}

function toEvents(raw: unknown): VideoWatchEvent[] | null {
  return Array.isArray(raw) ? (raw as VideoWatchEvent[]) : null
}

/**
 * Keeps the page's helper in step with its video and Settings › Video. `videoId` is the video the
 * page shows (null when it is not a video page).
 */
export function useVideoWatch(
  pageId: string,
  url: string,
  videoId: string | null,
  loading: boolean
): void {
  const active = videoId !== null || isYouTube(url)
  const segmentsOn = useVideoSettings((s) => s.segments)
  const skipKey = useVideoSettings((s) => s.skip.join(','))
  // YouTube's calm: the video Focus switch, or a running Focus session whose mood calms YouTube.
  const focus = useCalmNow().youtube
  const hideComments = useVideoSettings((s) => s.hideComments)
  const speedPerChannel = useVideoSettings((s) => s.speedPerChannel)
  const hover = useVideoSettings((s) => s.hoverCards && s.ai)
  const channels = useRef(new Map<string, string>())
  /** A setup is under way: a missing helper is not a reload yet. */
  const installing = useRef(false)
  /** Bumped when the page lost its helper (a reload): set it up again. */
  const [round, setRound] = useState(0)

  // The transcript, read quietly a few seconds into the video (an ad may still play at first, so
  // once more later) and kept, so the panel opens at once (essential-sites.md step 8, FOR-402).
  useEffect(() => {
    if (!videoId || loading) {
      return
    }
    const timers = READ_AHEAD_AFTER_MS.map((ms) =>
      setTimeout(() => void readTranscriptAhead(pageId, videoId), ms)
    )
    return () => timers.forEach(clearTimeout)
  }, [pageId, videoId, loading])

  useEffect(() => {
    if (!active || loading) {
      return
    }
    let stale = false
    installing.current = true
    void (async () => {
      const segments = segmentsOn && videoId ? await lookupSegments(videoId) : []
      const channel = videoId ? await readChannel(pageId, videoId) : ''
      if (stale) {
        return
      }
      if (videoId) {
        channels.current.set(videoId, channel)
        useVideoSegments.getState().set(pageId, videoId, segments)
      }
      const skip = skipKey.split(',')
      const speeds = useVideoSettings.getState().speeds
      await runInVideoPage(
        pageId,
        videoWatchScript({
          videoId: videoId ?? '',
          skip: segments.filter((segment) => skip.includes(segment.category)),
          speed: speedPerChannel && channel ? (speeds[channel] ?? null) : null,
          focus,
          hideComments,
          hover,
          css: VIDEO_FOCUS_CSS
        }),
        SCRIPT_TIMEOUT_MS
      )
      if (!stale) {
        installing.current = false
      }
    })()
    return () => {
      stale = true
      installing.current = false
    }
  }, [
    pageId,
    videoId,
    active,
    loading,
    round,
    segmentsOn,
    skipKey,
    focus,
    hideComments,
    speedPerChannel,
    hover
  ])

  useEffect(() => {
    if (!active || loading) {
      return
    }
    let busy = false
    const collect = (): void => {
      if (busy) {
        return
      }
      busy = true
      void runInVideoPage(pageId, VIDEO_WATCH_POLL_SCRIPT, SCRIPT_TIMEOUT_MS)
        .then((raw) => {
          const events = toEvents(raw)
          if (!events) {
            if (!installing.current) {
              installing.current = true
              setRound((value) => value + 1)
            }
            return
          }
          for (const event of events) {
            if (event.kind === 'skip') {
              showSkipped(pageId, event.segment)
              continue
            }
            const channel = channels.current.get(event.videoId)
            if (channel && useVideoSettings.getState().speedPerChannel) {
              useVideoSettings.getState().rememberSpeed(channel, event.speed)
            }
          }
        })
        .finally(() => {
          busy = false
        })
    }
    // Each second while the window shows. The page keeps what happened while it was hidden, and
    // it is collected as soon as the window shows again.
    return installWindowVisibilityInterval({ run: collect, intervalMs: POLL_MS })
  }, [pageId, active, loading])
}
