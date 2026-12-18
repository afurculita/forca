// Forca fork: the video tools as a card floating over the page (fleet/plans/youtube.md, "Where the
// tools show"). The page keeps its whole size. The strip on top drags the card anywhere in the page;
// it folds to a pill that shows the chapter playing, and a click on the pill opens it again.
import { useState } from 'react'
import { Minus, TvMinimalPlay } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { chapterAt } from '../../../../shared/fleet/video/video-time'
import { useVideoLayout } from './video-layout'
import { useVideo, type VideoSession } from './video-store'

const MAX_HEIGHT = 560
const MIN_HEIGHT = 240
/** Space kept free above and below the card. */
const MARGIN = 32

/** Where the card or pill sits: its saved spot, kept inside the page (below the address bar). */
function spotStyle(
  spot: { right: number; bottom: number },
  size: { width: number; height: number },
  top: number
): React.CSSProperties {
  return {
    right: `max(0px, min(${spot.right}px, calc(100% - ${size.width}px)))`,
    bottom: `max(0px, min(${spot.bottom}px, calc(100% - ${size.height + top}px)))`
  }
}

/** Drags the card or pill by its spot from the shell's right and bottom edges. */
function startDrag(event: React.PointerEvent<HTMLElement>, moved: () => void): void {
  const target = event.target
  if (event.button !== 0 || (target instanceof Element && target.closest('[data-video-no-drag]'))) {
    return
  }
  const element = event.currentTarget.closest<HTMLElement>('[data-video-float]')
  const shell = element?.parentElement
  if (!element || !shell) {
    return
  }
  event.preventDefault()
  const startX = event.clientX
  const startY = event.clientY
  const start = useVideoLayout.getState().spot
  const maxRight = shell.clientWidth - element.offsetWidth
  const top =
    shell.querySelector<HTMLElement>('[data-browser-page-chrome-inset]')?.offsetHeight ?? 0
  const maxBottom = shell.clientHeight - top - element.offsetHeight
  const release = acquireWebviewsDragPassthrough()
  let far = false
  const move = (next: PointerEvent): void => {
    const dx = next.clientX - startX
    const dy = next.clientY - startY
    far ||= Math.abs(dx) + Math.abs(dy) > 4
    useVideoLayout.getState().setSpot({
      right: Math.min(maxRight, start.right - dx),
      bottom: Math.min(maxBottom, start.bottom - dy)
    })
  }
  const up = (): void => {
    release()
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    if (far) {
      moved()
    }
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}

export function VideoFloatingCard({
  pageId,
  session,
  top,
  shellHeight,
  panelRef,
  children
}: {
  pageId: string
  session: VideoSession
  /** Where the page starts in its shell (below the address bar). */
  top: number
  shellHeight: number
  /** The element the panel's clock watches. */
  panelRef: (element: HTMLDivElement | null) => void
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const width = useVideo((s) => s.width)
  const time = useVideo((s) => s.time[pageId] ?? 0)
  const spot = useVideoLayout((s) => s.spot)
  const folded = useVideoLayout((s) => s.folded)
  const setFolded = useVideoLayout((s) => s.setFolded)
  // A drag that ends on the pill is not a click on it.
  const [dragged, setDragged] = useState(false)
  const height = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, shellHeight - top - MARGIN))
  const chapters =
    (session.info?.chapters.length ? session.info.chapters : session.summary?.chapters) ?? []
  const chapter = chapters[chapterAt(chapters, time)]?.title
  const title = session.info?.title ?? t('fleet.video.reading', 'Reading the video…')
  if (folded) {
    return (
      <div
        ref={panelRef}
        data-video-float=""
        data-video-panel=""
        data-video-place="floating"
        data-video-folded=""
        data-video-id={session.videoId}
        style={spotStyle(spot, { width: 280, height: 36 }, top)}
        className="absolute z-10 max-w-[280px]"
      >
        <button
          type="button"
          data-video-float-pill=""
          title={t('fleet.video.unfold', 'Open the video tools')}
          onPointerDown={(event) => startDrag(event, () => setDragged(true))}
          onClick={() => {
            if (dragged) {
              setDragged(false)
              return
            }
            setFolded(false)
          }}
          className="flex w-full items-center gap-2 rounded-full border border-border bg-popover px-3 py-1.5 text-left text-[12px] text-popover-foreground shadow-lg hover:bg-accent hover:text-accent-foreground"
        >
          <TvMinimalPlay className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{chapter ?? title}</span>
        </button>
      </div>
    )
  }
  return (
    <div
      ref={panelRef}
      data-video-float=""
      data-video-panel=""
      data-video-place="floating"
      data-video-id={session.videoId}
      style={{ width, height, ...spotStyle(spot, { width, height }, top) }}
      className="absolute z-10 flex flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-2xl"
    >
      <div
        data-video-float-grip=""
        title={t('fleet.video.dragCard', 'Drag to move')}
        onPointerDown={(event) => startDrag(event, () => undefined)}
        className="relative flex h-5 shrink-0 cursor-grab items-center justify-center active:cursor-grabbing"
      >
        <span aria-hidden className="h-1 w-8 rounded-full bg-muted-foreground/30" />
        <button
          type="button"
          data-video-no-drag=""
          data-video-fold=""
          aria-label={t('fleet.video.fold', 'Fold the video tools')}
          title={t('fleet.video.fold', 'Fold the video tools')}
          onClick={() => setFolded(true)}
          className="absolute top-0.5 right-1.5 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <Minus className="size-3.5" aria-hidden />
        </button>
      </div>
      {children}
    </div>
  )
}
