// Forca fork: the video's sponsor and other segments on a thin timeline under the panel header
// (fleet/plans/youtube.md, step 4). Skipped kinds are strong, shown-only kinds are faint. A click on
// a segment plays it from its start, without skipping it.
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { useVideoSettings } from './video-settings'
import { useVideo } from './video-store'
import { playSegment, segmentLabel, useVideoSegments } from './video-watch'

export function VideoSegmentsBar({
  pageId,
  videoId,
  length
}: {
  pageId: string
  videoId: string
  length: number
}): React.JSX.Element | null {
  const t = useTranslate()
  const found = useVideoSegments((s) => s.byPage[pageId])
  const skip = useVideoSettings((s) => s.skip)
  const on = useVideoSettings((s) => s.segments)
  const now = useVideo((s) => s.time[pageId] ?? 0)
  const segments = found?.videoId === videoId ? found.segments : []
  if (!on || segments.length === 0 || length <= 0) {
    return null
  }
  const at = (seconds: number) => `${Math.min(100, Math.max(0, (seconds / length) * 100))}%`
  return (
    <div data-video-segments="" className="px-3 pt-2">
      <div className="relative h-1.5 rounded-full bg-muted">
        {segments.map((segment) => {
          const skipped = skip.includes(segment.category)
          const label = `${segmentLabel(t, segment.category)} · ${formatVideoTime(segment.start)}–${formatVideoTime(segment.end)}`
          return (
            <button
              key={segment.id}
              type="button"
              data-video-segment={segment.category}
              data-video-segment-skipped={skipped ? '' : undefined}
              title={
                skipped
                  ? `${label} · ${t('fleet.video.segmentSkipped', 'skipped; click to watch it')}`
                  : label
              }
              aria-label={label}
              onClick={() => playSegment(pageId, segment)}
              style={{
                left: at(segment.start),
                width: `max(3px, calc(${at(segment.end)} - ${at(segment.start)}))`
              }}
              className="absolute inset-y-0 rounded-full"
            />
          )
        })}
        <span
          aria-hidden
          className="absolute -top-0.5 h-2.5 w-0.5 rounded-full bg-foreground"
          style={{ left: at(now) }}
        />
      </div>
    </div>
  )
}
