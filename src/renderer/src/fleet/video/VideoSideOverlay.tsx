// Forca fork: the video tools drawn over YouTube's own sidebar (fleet/plans/youtube.md, "Where the
// tools show"). A button in the panel's header (YoutubeListButton) shows YouTube's column again
// (up next, playlist); with it showing, a small "Video tools" button stays in its top corner.
import { ListVideo } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useVideoSettings } from './video-settings'
import { useYoutubeSideTab, type YoutubeSide } from './video-youtube-side'

export function VideoSideOverlay({
  side,
  videoId,
  panelRef,
  children
}: {
  side: YoutubeSide
  videoId: string
  panelRef: (element: HTMLDivElement | null) => void
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const tab = useYoutubeSideTab((s) => s.tab)
  const setTab = useYoutubeSideTab((s) => s.setTab)
  if (tab === 'youtube') {
    return (
      <div
        style={{ left: side.left, top: side.top, width: side.width }}
        className="pointer-events-none absolute z-10 flex justify-end"
      >
        <button
          type="button"
          data-video-side-tab="tools"
          onClick={() => setTab('tools')}
          className="pointer-events-auto rounded-full border border-border bg-popover px-3 py-1 text-[12px] text-popover-foreground shadow-md hover:bg-accent hover:text-accent-foreground"
        >
          {t('fleet.video.sideTools', 'Video tools')}
        </button>
      </div>
    )
  }
  return (
    <div
      ref={panelRef}
      data-video-panel=""
      data-video-place="youtube"
      data-video-id={videoId}
      style={{ left: side.left, top: side.top, width: side.width, height: side.height }}
      className="absolute z-10 flex flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground"
    >
      {children}
    </div>
  )
}

/** In the panel's header while the tools cover YouTube's column: show that column again. */
export function YoutubeListButton(): React.JSX.Element | null {
  const t = useTranslate()
  const place = useVideoSettings((s) => s.place)
  const setTab = useYoutubeSideTab((s) => s.setTab)
  if (place !== 'youtube') {
    return null
  }
  const label = t('fleet.video.sideYoutubeList', "Show YouTube's list")
  return (
    <button
      type="button"
      data-video-side-tab="youtube"
      aria-label={label}
      title={label}
      onClick={() => setTab('youtube')}
      className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
    >
      <ListVideo className="size-3.5" aria-hidden />
    </button>
  )
}
