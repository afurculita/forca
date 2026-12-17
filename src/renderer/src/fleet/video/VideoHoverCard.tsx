// Forca fork: the ⌥-hover summary card over YouTube's lists (fleet/plans/youtube.md, step 6). It
// sits beside the video under the pointer; a click on a point opens the video at that moment.
// Esc, a click in the page or scrolling closes it.
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { usePageShell } from './use-page-shell'
import { useVideoCards } from './video-hover-card'
import { useVideo } from './video-store'

const CARD_WIDTH = 320
const GAP = 10
/** About as tall as a ready card, so it is never drawn below the page's bottom edge. */
const CARD_HEIGHT = 280
const POINTS = 3

/** Opens the video at `seconds` in the same page. */
function openAt(pageId: string, videoId: string, seconds: number): void {
  const webview = webviewRegistry.get(pageId)
  if (!webview) {
    return
  }
  try {
    const url = new URL('/watch', webview.getURL())
    url.searchParams.set('v', videoId)
    if (seconds > 0) {
      url.searchParams.set('t', `${Math.floor(seconds)}s`)
    }
    void webview.loadURL(url.toString())
  } catch {
    // A page with no address yet: nothing to open from.
  }
  useVideoCards.getState().show(pageId, null)
}

export function VideoHoverCard({ pageId }: { pageId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const target = useVideoCards((s) => s.target[pageId] ?? null)
  const card = useVideoCards((s) => (target ? s.cards[target.videoId] : undefined))
  const panelWidth = useVideo((s) => (s.open[pageId] ? s.width : 0))
  const { shell, top } = usePageShell(pageId)
  if (!shell || !target) {
    return null
  }
  const [x, y, width] = target.rect
  const room = shell.clientWidth - panelWidth
  const right = x + width + GAP
  const left = right + CARD_WIDTH <= room - 8 ? right : Math.max(8, x - GAP - CARD_WIDTH)
  const lowest = shell.clientHeight - top - CARD_HEIGHT - 8
  const cardTop = Math.max(8, Math.min(y, lowest))
  const summary = card?.state === 'ready' ? card.summary : null
  return createPortal(
    <div
      data-video-card={card?.state ?? 'reading'}
      style={{ left, top: top + cardTop, width: CARD_WIDTH }}
      className="absolute z-20 rounded-lg border border-border bg-popover p-3 text-[12.5px] leading-snug text-popover-foreground shadow-lg"
    >
      <div className="mb-1.5 flex items-start gap-2">
        <span className="min-w-0 flex-1 font-medium">{summary?.title || target.title}</span>
        <button
          type="button"
          aria-label={t('fleet.video.cardClose', 'Close')}
          onClick={() => useVideoCards.getState().show(pageId, null)}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {summary ? (
        <>
          <p className="m-0">{summary.short}</p>
          <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0">
            {summary.points.slice(0, POINTS).map((point) => (
              <li key={point.t} className="flex gap-1.5">
                <button
                  type="button"
                  data-video-card-time={point.t}
                  onClick={() => openAt(pageId, target.videoId, point.t)}
                  className="h-fit shrink-0 rounded bg-muted px-1 font-mono text-[11px] tabular-nums hover:bg-accent hover:text-accent-foreground"
                >
                  {formatVideoTime(point.t)}
                </button>
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-1.5 text-[11px] text-muted-foreground">
            {t('fleet.video.cardNote', 'AI summary · Esc closes')}
          </p>
        </>
      ) : (
        <p className="m-0 text-muted-foreground">
          {card?.state === 'none'
            ? t('fleet.video.cardNone', 'No transcript to sum up.')
            : card?.state === 'summing'
              ? t('fleet.video.cardSumming', 'Summing it up…')
              : t('fleet.video.cardReading', 'Reading the video out of sight…')}
        </p>
      )}
    </div>,
    shell
  )
}
