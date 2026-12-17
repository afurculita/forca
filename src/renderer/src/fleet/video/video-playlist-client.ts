// Forca fork: "Sum up the playlist" (fleet/plans/youtube.md, step 6). Each video of the playlist
// is summed up like the panel does (read out of sight when it is not the one playing, and kept,
// so opening it later is instant); then Haiku says what the playlist covers and what each video
// adds. Behind a setting, since every video is a page load. Kept for this run by playlist.
import { create } from 'zustand'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import {
  VIDEO_PLAYLIST_SCRIPT,
  type GuestPlaylist
} from '../../../../shared/fleet/video/video-guest-scripts'
import {
  VIDEO_PLAYLIST_MAX,
  type VideoHiddenReply,
  type VideoPlaylist,
  type VideoPlaylistItem,
  type VideoPlaylistReply
} from '../../../../shared/fleet/video/video-playlist'
import { requestSummary, runInVideoPage } from './video-actions'
import { appLanguageName } from './video-languages'
import { savedSummary } from './video-saved'
import type { VideoSession } from './video-store'

const READ_TIMEOUT_MS = 90_000
const CALL_TIMEOUT_MS = 90_000
const AT_ONCE = 2

export type PlaylistState =
  | { state: 'working'; done: number; total: number }
  | { state: 'ready'; result: VideoPlaylist; titles: Record<string, string> }
  | { state: 'failed' }

export const useVideoPlaylists = create<{
  byList: Record<string, PlaylistState>
  set: (listId: string, value: PlaylistState) => void
}>((set) => ({
  byList: {},
  set: (listId, value) => set((state) => ({ byList: { ...state.byList, [listId]: value } }))
}))

export function toPlaylist(raw: unknown): GuestPlaylist | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const entry = raw as Partial<Record<keyof GuestPlaylist, unknown>>
  const videos = Array.isArray(entry.videos) ? entry.videos : []
  const clean = videos
    .map(
      (video: unknown) =>
        (video && typeof video === 'object' ? video : {}) as Record<string, unknown>
    )
    .filter((video) => typeof video.videoId === 'string' && /^[\w-]{6,20}$/.test(video.videoId))
    .map((video) => ({
      videoId: video.videoId as string,
      title: typeof video.title === 'string' ? video.title.slice(0, 300) : ''
    }))
  return typeof entry.listId === 'string' && entry.listId && clean.length >= 2
    ? {
        listId: entry.listId.slice(0, 100),
        title: typeof entry.title === 'string' ? entry.title.slice(0, 300) : '',
        videos: clean.slice(0, VIDEO_PLAYLIST_MAX)
      }
    : null
}

/** The playlist the page plays from, or null. Cheap: reads the list YouTube already shows. */
export async function readPlaylist(pageId: string): Promise<GuestPlaylist | null> {
  return toPlaylist(await runInVideoPage(pageId, VIDEO_PLAYLIST_SCRIPT, 3000))
}

/** The short summary of one video of the list: kept, the open one, or read out of sight. */
async function shortOf(
  pageId: string,
  partition: string,
  videoId: string,
  session: VideoSession
): Promise<string> {
  const kept = savedSummary(videoId, appLanguageName())
  if (kept) {
    return kept.short
  }
  if (session.videoId === videoId && session.info && session.transcript.state === 'ready') {
    return (await requestSummary(pageId, session.info, session.transcript.lines))?.short ?? ''
  }
  const reply = await callRuntimeRpc<VideoHiddenReply>(
    { kind: 'local' },
    'fleetVideo.readHidden',
    { partition, videoId },
    { timeoutMs: READ_TIMEOUT_MS }
  ).catch(() => null)
  const video = reply?.video
  if (!video || video.lines.length === 0) {
    return ''
  }
  const summary = await requestSummary(`${pageId}:playlist:${videoId}`, video.info, video.lines)
  return summary?.short ?? ''
}

export async function sumUpPlaylist(
  pageId: string,
  playlist: GuestPlaylist,
  session: VideoSession
): Promise<void> {
  const { set } = useVideoPlaylists.getState()
  const known = useVideoPlaylists.getState().byList[playlist.listId]
  if (known && known.state !== 'failed') {
    return
  }
  const partition = webviewRegistry.get(pageId)?.getAttribute('partition') ?? ''
  const total = playlist.videos.length
  let done = 0
  set(playlist.listId, { state: 'working', done, total })
  const items: VideoPlaylistItem[] = playlist.videos.map((video) => ({ ...video, short: '' }))
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next]
      next += 1
      item.short = (await shortOf(pageId, partition, item.videoId, session)).slice(0, 2000)
      done += 1
      set(playlist.listId, { state: 'working', done, total })
    }
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, worker))
  const reply = await callRuntimeRpc<VideoPlaylistReply>(
    { kind: 'local' },
    'fleetVideo.playlist',
    { pageId, title: playlist.title, language: appLanguageName(), videos: items },
    { timeoutMs: CALL_TIMEOUT_MS }
  ).catch(() => null)
  const result = reply?.result ?? null
  set(
    playlist.listId,
    result
      ? {
          state: 'ready',
          result,
          titles: Object.fromEntries(items.map((item) => [item.videoId, item.title]))
        }
      : { state: 'failed' }
  )
}
