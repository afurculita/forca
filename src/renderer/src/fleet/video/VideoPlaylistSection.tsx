// Forca fork: "This playlist" at the end of the Summary tab (fleet/plans/youtube.md, step 6). Shown
// when the video plays from a playlist and the setting is on; one click sums up the whole list.
import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { GuestPlaylist } from '../../../../shared/fleet/video/video-guest-scripts'
import { readPlaylist, sumUpPlaylist, useVideoPlaylists } from './video-playlist-client'
import { useVideoSettings } from './video-settings'
import type { VideoSession } from './video-store'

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
      <div className="mt-3 mb-1 flex items-center justify-between text-[11px] tracking-wide text-muted-foreground uppercase">
        <span>{t('fleet.video.playlist', 'This playlist')}</span>
        {found?.state === 'ready' ? (
          <span
            data-video-ai=""
            className="rounded border border-border px-1 text-[10.5px] tracking-normal normal-case"
          >
            AI
          </span>
        ) : null}
      </div>
      {found?.state === 'ready' ? (
        <div data-video-late="">
          {found.result.overview ? <p className="m-0">{found.result.overview}</p> : null}
          <ol className="m-0 mt-1.5 flex flex-col gap-1.5 pl-4">
            {found.result.videos.map((video) => (
              <li key={video.videoId} data-video-playlist-item={video.videoId}>
                <button
                  type="button"
                  onClick={() => openInList(pageId, playlist.listId, video.videoId)}
                  className={
                    video.videoId === session.videoId
                      ? 'text-left font-medium text-foreground'
                      : 'text-left font-medium text-foreground underline-offset-2 hover:underline'
                  }
                >
                  {found.titles[video.videoId] || video.videoId}
                </button>
                <span className="block text-muted-foreground">{video.line}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : found?.state === 'working' ? (
        <p className="m-0 text-muted-foreground" data-video-playlist-progress="">
          {t('fleet.video.playlistWorking', 'Reading video {{done}} of {{total}}…', {
            done: Math.min(found.done + 1, found.total),
            total: found.total
          })}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-video-playlist-run=""
            onClick={() => void sumUpPlaylist(pageId, playlist, session)}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[12px] text-card-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <Sparkles className="size-3.5" aria-hidden />
            {t('fleet.video.playlistRun', 'Sum up the playlist ({{count}} videos)', {
              count: playlist.videos.length
            })}
          </button>
          {found?.state === 'failed' ? (
            <span className="text-[12px] text-muted-foreground">
              {t('fleet.video.playlistFailed', 'No summary this time.')}
            </span>
          ) : null}
        </div>
      )}
    </section>
  )
}
