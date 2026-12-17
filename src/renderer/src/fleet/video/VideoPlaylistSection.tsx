// Forca fork: "This playlist" at the end of the Summary tab (fleet/plans/youtube.md, step 6). Shown
// when the video plays from a playlist and the setting is on; one click sums up the whole list.
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { GuestPlaylist } from '../../../../shared/fleet/video/video-guest-scripts'
import {
  readPlaylist,
  showKeptPlaylist,
  sumUpPlaylist,
  useVideoPlaylists
} from './video-playlist-client'
import { useVideoSettings } from './video-settings'
import type { VideoSession } from './video-store'
import { RunRow, SummaryHeading } from './VideoSummaryParts'

/** Plays another video of the list in this page, keeping the list. */
function openInList(pageId: string, listId: string, videoId: string): void {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return
  }
  try {
    const url = new URL('/watch', webview.getURL())
    url.searchParams.set('v', videoId)
    url.searchParams.set('list', listId)
    void webview.loadURL(url.toString())
  } catch {
    // No address yet: nothing to open from.
  }
}

export function VideoPlaylistSection({
  pageId,
  session
}: {
  pageId: string
  session: VideoSession
}): React.JSX.Element | null {
  const t = useTranslate()
  const on = useVideoSettings((s) => s.playlist && s.ai)
  const [playlist, setPlaylist] = useState<GuestPlaylist | null>(null)
  const found = useVideoPlaylists((s) => (playlist ? s.byList[playlist.listId] : undefined))
  useEffect(() => {
    if (!on) {
      return
    }
    let stale = false
    void readPlaylist(pageId).then((read) => {
      if (!stale) {
        if (read) {
          showKeptPlaylist(read.listId)
        }
        setPlaylist(read)
      }
    })
    return () => {
      stale = true
    }
  }, [on, pageId, session.videoId])
  if (!on || !playlist) {
    return null
  }
  return (
    <section data-video-playlist={found?.state ?? 'idle'}>
      <SummaryHeading
        text={t('fleet.video.playlist', 'This playlist')}
        note={
          found?.state === 'ready'
            ? t('fleet.video.playlistCount', '{{count}} videos', {
                count: playlist.videos.length,
                defaultValue_one: '{{count}} video'
              })
            : undefined
        }
      />
      {found?.state === 'ready' ? (
        <div data-video-late="">
          {found.result.overview ? <p className="m-0">{found.result.overview}</p> : null}
          <ol className="m-0 mt-2.5 flex list-none flex-col gap-2 p-0">
            {found.result.videos.map((video, index) => {
              const current = video.videoId === session.videoId
              return (
                <li
                  key={video.videoId}
                  data-video-playlist-item={video.videoId}
                  {...(current ? { 'data-now': '' } : {})}
                  className="flex items-baseline gap-2.5"
                >
                  <span className="w-5 shrink-0 text-right text-[12px] text-muted-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openInList(pageId, playlist.listId, video.videoId)}
                      className="rounded-sm text-left leading-snug font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {found.titles[video.videoId] || video.videoId}
                    </button>
                    {current ? (
                      <span className="ml-2 text-[11px] text-muted-foreground">
                        {t('fleet.video.playing', 'Playing')}
                      </span>
                    ) : null}
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">
                      {video.line}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      ) : found?.state === 'working' ? (
        <div data-video-playlist-progress="">
          <p className="m-0 text-muted-foreground">
            {t('fleet.video.playlistWorking', 'Reading video {{done}} of {{total}}…', {
              done: Math.min(found.done + 1, found.total),
              total: found.total
            })}
          </p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground/70 transition-[width] duration-300"
              style={{ width: `${Math.round((found.done / Math.max(1, found.total)) * 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <div>
          <RunRow
            data-video-playlist-run=""
            label={t('fleet.video.playlistRunTitle', 'Sum up the playlist')}
            note={t('fleet.video.playlistCount', '{{count}} videos', {
              count: playlist.videos.length,
              defaultValue_one: '{{count}} video'
            })}
            onClick={() => void sumUpPlaylist(pageId, playlist, session)}
          />
          {found?.state === 'failed' ? (
            <p className="m-0 mt-1.5 text-[12px] text-muted-foreground">
              {t('fleet.video.playlistFailed', 'No summary this time.')}
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}
