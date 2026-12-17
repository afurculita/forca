// Forca fork: the ⌥-hover summary card (fleet/plans/youtube.md, step 6). The page's helper reports
// the video under the pointer while ⌥ is held; Forca shows a card with that video's summary: a kept
// one at once, otherwise the video is read in a hidden page and summed up. Behind a setting, since
// each new video is a page load.
import { useEffect } from 'react'
import { create } from 'zustand'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { VideoHiddenReply } from '../../../../shared/fleet/video/video-playlist'
import type { VideoSummary } from '../../../../shared/fleet/video/video-summary'
import { requestSummary } from './video-actions'
import { appLanguageName } from './video-languages'
import { savedSummary } from './video-saved'
import { useVideoSettings } from './video-settings'

const HOVER_MARK = '__forca_hover__'
const READ_TIMEOUT_MS = 90_000

export type HoverTarget = {
  videoId: string
  title: string
  /** Where the video sits in the page: left, top, width, height in CSS pixels. */
  rect: [number, number, number, number]
}

export type CardState =
  | { state: 'reading' }
  | { state: 'summing' }
  | {
      state: 'ready'
      summary: VideoSummary
      /** Channel and length, when the video was read just now. */
      about?: { channel: string; lengthSeconds: number }
    }
  | { state: 'none' }

export const useVideoCards = create<{
  /** Browser page id -> the video whose card shows there. */
  target: Record<string, HoverTarget | null>
  /** Video id -> its card's state. */
  cards: Record<string, CardState>
  show: (pageId: string, target: HoverTarget | null) => void
  set: (videoId: string, card: CardState) => void
}>((set) => ({
  target: {},
  cards: {},
  show: (pageId, target) => set((state) => ({ target: { ...state.target, [pageId]: target } })),
  set: (videoId, card) => set((state) => ({ cards: { ...state.cards, [videoId]: card } }))
}))

export function toHoverTarget(raw: string): HoverTarget | null {
  try {
    const value: unknown = JSON.parse(raw)
    const entry = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
    const rect = Array.isArray(entry.rect) ? entry.rect : []
    if (
      typeof entry.videoId !== 'string' ||
      !/^[\w-]{6,20}$/.test(entry.videoId) ||
      rect.length !== 4 ||
      !rect.every((n) => typeof n === 'number' && Number.isFinite(n))
    ) {
      return null
    }
    return {
      videoId: entry.videoId,
      title: typeof entry.title === 'string' ? entry.title.slice(0, 300) : '',
      rect: rect as HoverTarget['rect']
    }
  } catch {
    return null
  }
}

/** Reads the video out of sight and sums it up; a kept summary shows at once. */
async function loadCard(pageId: string, videoId: string): Promise<void> {
  const { cards, set } = useVideoCards.getState()
  const known = cards[videoId]
  if (known && known.state !== 'none') {
    return
  }
  const kept = savedSummary(videoId, appLanguageName())
  if (kept) {
    set(videoId, { state: 'ready', summary: kept })
    return
  }
  const partition = webviewRegistry.get(pageId)?.getAttribute('partition') ?? ''
  set(videoId, { state: 'reading' })
  const reply = await callRuntimeRpc<VideoHiddenReply>(
    { kind: 'local' },
    'fleetVideo.readHidden',
    { partition, videoId },
    { timeoutMs: READ_TIMEOUT_MS }
  ).catch(() => null)
  const video = reply?.video ?? null
  if (!video || video.lines.length === 0) {
    set(videoId, { state: 'none' })
    return
  }
  set(videoId, { state: 'summing' })
  const summary = await requestSummary(`${pageId}:card`, video.info, video.lines)
  set(
    videoId,
    summary
      ? {
          state: 'ready',
          summary,
          about: { channel: video.info.channel, lengthSeconds: video.info.lengthSeconds }
        }
      : { state: 'none' }
  )
}

/** Listens to the page's hover reports while the setting (and the AI parts) are on. */
export function useVideoHover(pageId: string): void {
  const on = useVideoSettings((s) => s.hoverCards && s.ai)
  useEffect(() => {
    if (!on) {
      return
    }
    const listen = (event: Event): void => {
      const message = (event as Event & { message?: unknown }).message
      if (typeof message !== 'string' || !message.startsWith(HOVER_MARK)) {
        return
      }
      const target = toHoverTarget(message.slice(HOVER_MARK.length))
      useVideoCards.getState().show(pageId, target)
      if (target) {
        void loadCard(pageId, target.videoId)
      }
    }
    // The page's webview can register after this mounts, or be replaced: keep the listener on
    // whichever one is current.
    let webview: Electron.WebviewTag | null = null
    const attach = (): void => {
      const next = webviewRegistry.get(pageId) ?? null
      if (next === webview) {
        return
      }
      webview?.removeEventListener('console-message', listen)
      webview = next
      webview?.addEventListener('console-message', listen)
    }
    // At once, then each second while the window shows (no hover happens in a hidden window).
    const stop = installWindowVisibilityInterval({ run: attach, intervalMs: 1000 })
    return () => {
      stop()
      webview?.removeEventListener('console-message', listen)
      useVideoCards.getState().show(pageId, null)
    }
  }, [pageId, on])
}
