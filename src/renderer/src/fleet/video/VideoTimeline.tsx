// Forca fork: the video's timeline under the panel header (fleet/plans/youtube.md, steps 1 and 4).
// It shows how far the video has played, a tick where each chapter starts, the sponsor and other
// segments, and the playhead. A click on the line jumps there; a click on a segment plays it from
// its start, without skipping it. Skipped kinds are strong, shown-only kinds are faint.
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime, type VideoChapter } from '../../../../shared/fleet/video/video-time'
import { seekVideo } from './video-actions'
import { useVideoSettings } from './video-settings'
import { useVideo } from './video-store'
import { playSegment, segmentLabel, useVideoSegments } from './video-watch'

export function VideoTimeline({
  pageId,
  videoId,
  length,
  chapters
}: {
  pageId: string
  videoId: string
  length: number
  chapters: VideoChapter[]
}): React.JSX.Element | null {
  const t = useTranslate()
  const found = useVideoSegments((s) => s.byPage[pageId])
  const skip = useVideoSettings((s) => s.skip)
  const on = useVideoSettings((s) => s.segments)
  const now = useVideo((s) => s.time[pageId] ?? 0)
  if (length <= 0) {
    return null
  }
  const segments = on && found?.videoId === videoId ? found.segments : []
  const at = (seconds: number) => `${Math.min(100, Math.max(0, (seconds / length) * 100))}%`
  return (
    <div
      data-video-timeline=""
      {...(segments.length > 0 ? { 'data-video-segments': '' } : {})}
      role="slider"
      tabIndex={0}
      aria-label={t('fleet.video.timeline', 'Video timeline')}
      aria-valuemin={0}
      aria-valuemax={length}
      aria-valuenow={Math.floor(now)}
      aria-valuetext={formatVideoTime(now)}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        seekVideo(pageId, Math.floor(((event.clientX - box.left) / box.width) * length))
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 30 : 5
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          const next = now + (event.key === 'ArrowRight' ? step : -step)
          seekVideo(pageId, Math.max(0, Math.min(length, Math.floor(next))))
        }
      }}
      className="group relative mx-3 mt-2 h-4 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-muted" />
      <div
        className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-foreground/80"
        style={{ width: at(now) }}
      />
      {chapters
        .filter((chapter) => chapter.start > 0)
        .map((chapter) => (
          <span
            key={`${chapter.start}-${chapter.title}`}
            data-video-tick=""
            style={{ left: at(chapter.start) }}
          />
        ))}
      {segments.map((segment) => {
        const skipped = skip.includes(segment.category)
        const label = `${segmentLabel(t, segment.category)}, ${formatVideoTime(segment.start)}–${formatVideoTime(segment.end)}`
        return (
          <button
            key={segment.id}
            type="button"
            data-video-segment={segment.category}
            data-video-segment-skipped={skipped ? '' : undefined}
            title={
              skipped
                ? `${label}. ${t('fleet.video.segmentSkipped', 'Skipped; click to watch it')}`
                : label
            }
            aria-label={label}
            onClick={(event) => {
              event.stopPropagation()
              playSegment(pageId, segment)
            }}
            style={{
              left: at(segment.start),
              width: `max(3px, calc(${at(segment.end)} - ${at(segment.start)}))`
            }}
            className="absolute top-1/2 h-[5px] -translate-y-1/2 rounded-full"
          />
        )
      })}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-background transition-transform group-hover:scale-125"
        style={{ left: at(now) }}
      />
    </div>
  )
}
