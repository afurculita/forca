// Forca fork: the thin map beside the transcript (fleet/plans/youtube.md, "Transcript as an
// article"). The whole video top to bottom: the part already played is shaded, key points are
// yellow, notes blue, search hits dark, and a line marks where the video is. A click scrolls the
// text there; the video keeps playing (the header's timeline is the one that seeks).
import { useTranslate } from '@/i18n/use-translate'

export type MapMark = { t: number; kind: 'key' | 'note' | 'hit' }

const MARK_CLASS: Record<MapMark['kind'], string> = {
  key: 'bg-yellow-500',
  note: 'bg-sky-600',
  hit: 'bg-foreground'
}

export function VideoTranscriptMap({
  duration,
  now,
  marks,
  top,
  height,
  onPick
}: {
  duration: number
  now: number
  marks: readonly MapMark[]
  /** Sticky offset below the tab's header. */
  top: number
  height: number
  onPick: (seconds: number) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (duration <= 0 || height < 60) {
    return null
  }
  const at = (seconds: number): string =>
    `${Math.min(100, Math.max(0, (seconds / duration) * 100))}%`
  return (
    <div
      data-video-map=""
      role="presentation"
      title={t(
        'fleet.video.mapTitle',
        'The whole video: key points, notes and matches. A click scrolls the text; the video keeps playing.'
      )}
      style={{ top, height }}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        onPick(((event.clientY - box.top) / box.height) * duration)
      }}
      className="sticky w-3 shrink-0 cursor-pointer self-start overflow-hidden rounded-full bg-foreground/10 ring-1 ring-foreground/15 ring-inset transition-colors hover:bg-foreground/15"
    >
      <div className="absolute inset-x-0 top-0 bg-foreground/25" style={{ height: at(now) }} />
      {marks.map((mark, index) => (
        <div
          key={index}
          data-video-map-mark={mark.kind}
          className={`absolute inset-x-0 h-1 -translate-y-1/2 ${MARK_CLASS[mark.kind]}`}
          style={{ top: at(mark.t) }}
        />
      ))}
      <div
        className="absolute inset-x-0 h-[3px] -translate-y-1/2 bg-foreground"
        style={{ top: at(now) }}
      />
    </div>
  )
}
