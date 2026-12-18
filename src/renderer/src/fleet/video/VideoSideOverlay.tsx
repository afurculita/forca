// Forca fork: the video tools drawn over YouTube's own sidebar (fleet/plans/youtube.md, "Where the
// tools show"). A switch on top flips between the tools and YouTube's column (up next, playlist);
// with YouTube's column showing, a small "Video tools" button stays in its top corner.
import { useTranslate } from '@/i18n/use-translate'
import { useYoutubeSideTab, type YoutubeSide } from './video-youtube-side'

const SWITCH =
  'rounded-md px-2 py-0.5 text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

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
  const tools = t('fleet.video.sideTools', 'Video tools')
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
          {tools}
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
      <div role="tablist" className="flex gap-1 px-3 pt-2">
        <button
          type="button"
          role="tab"
          aria-selected
          data-video-side-tab="tools"
          className={`${SWITCH} bg-secondary font-medium text-foreground`}
        >
          {tools}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={false}
          data-video-side-tab="youtube"
          onClick={() => setTab('youtube')}
          className={`${SWITCH} text-muted-foreground hover:bg-accent hover:text-accent-foreground`}
        >
          {t('fleet.video.sideYoutube', 'YouTube')}
        </button>
      </div>
      {children}
    </div>
  )
}
