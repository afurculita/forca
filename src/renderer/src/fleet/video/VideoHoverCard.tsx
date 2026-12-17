// Forca fork: the ⌥-hover summary card over YouTube's lists (fleet/plans/youtube.md, step 6). It
// sits beside the video under the pointer; a click on a point opens the video at that moment.
// Esc, a click in the page or scrolling closes it.
import { createPortal } from 'react-dom'
import { Sparkles, X } from 'lucide-react'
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
  const about = card?.state === 'ready' ? card.about : undefined
  const meta = about?.channel
    ? t('fleet.video.byline', '{{channel}}, {{length}}', {
        channel: about.channel,
        length: formatVideoTime(about.lengthSeconds)
      })
    : summary
      ? target.title
      : ''
  return createPortal(
    <div
      data-video-card={card?.state ?? 'reading'}
      style={{ left, top: top + cardTop, width: CARD_WIDTH }}
      className="absolute z-20 rounded-xl border border-border bg-popover px-3.5 pt-3 pb-2.5 text-[12.5px] leading-snug text-popover-foreground shadow-xl"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {meta ? <div className="truncate text-[11.5px] text-muted-foreground">{meta}</div> : null}
          <div className="mt-0.5 text-[14px] leading-snug font-semibold">
            {summary?.title || target.title}
          </div>
        </div>
        <button
          type="button"
          aria-label={t('fleet.video.cardClose', 'Close (Esc)')}
          title={t('fleet.video.cardClose', 'Close (Esc)')}
          onClick={() => useVideoCards.getState().show(pageId, null)}
          className="-mt-0.5 -mr-1 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {summary ? (
        <>
          <p className="m-0 mt-1.5">{summary.short}</p>
          <ul className="m-0 mt-2 flex list-none flex-col p-0">
            {summary.points.slice(0, POINTS).map((point) => (
              <li key={point.t}>
                <button
                  type="button"
                  data-video-card-time={point.t}
                  onClick={() => openAt(pageId, target.videoId, point.t)}
                  className="-mx-1.5 flex w-[calc(100%+12px)] items-baseline rounded-md px-1.5 py-1 text-left hover:bg-accent hover:text-accent-foreground"
                >
                  <span className="mr-2.5 w-9 shrink-0 text-right text-[11.5px] text-muted-foreground tabular-nums">
                    {formatVideoTime(point.t)}
                  </span>
                  <span>{point.text}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center gap-1.5 border-t border-border pt-2 text-[11.5px] text-muted-foreground">
            <Sparkles className="size-3" aria-hidden />
            <span className="flex-1">{t('fleet.video.cardAi', 'AI summary')}</span>
            <button
              type="button"
              data-video-card-open=""
              onClick={() => openAt(pageId, target.videoId, 0)}
              className="rounded-md border border-border px-2 py-0.5 font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              {t('fleet.video.cardOpen', 'Open video')}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-2">
          {card?.state === 'none' ? null : (
            <div className="mb-2 flex flex-col gap-1.5" aria-hidden>
              <div data-video-skeleton="" className="w-full" />
              <div data-video-skeleton="" className="w-4/5" />
            </div>
          )}
          <p className="m-0 text-[12px] text-muted-foreground">
            {card?.state === 'none'
              ? t('fleet.video.cardNone', 'No transcript to sum up.')
              : card?.state === 'summing'
                ? t('fleet.video.cardSumming', 'Summing it up…')
                : t('fleet.video.cardReading', 'Reading the video out of sight…')}
          </p>
        </div>
      )}
    </div>,
    shell
  )
}
