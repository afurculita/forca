// Forca fork: the day as one coloured strip by mood (fleet/plans/focus-tools.md, step 4, variant
// A). Each focus stretch sits at its time of day; amber ticks are the times a blocked site was
// opened anyway.
import {
  focusDayStart,
  focusRibbonHours,
  type FocusSegment
} from '../../../../shared/fleet/focus/focus-log'
import { moodGradient } from './focus-look'

const HOUR_MS = 3_600_000

export function FocusDayRibbon({
  day,
  segments,
  openedAt
}: {
  day: string
  segments: readonly FocusSegment[]
  openedAt: readonly number[]
}): React.JSX.Element {
  const { from, to } = focusRibbonHours(segments, day)
  const origin = focusDayStart(day) + from * HOUR_MS
  const span = (to - from) * HOUR_MS
  const percent = (at: number): number => Math.min(100, Math.max(0, ((at - origin) / span) * 100))
  const labels: number[] = []
  for (let hour = Math.ceil(from / 3) * 3; hour <= to; hour += 3) {
    labels.push(hour)
  }
  return (
    <div data-forca-focus-ribbon="">
      <div className="relative h-[26px] overflow-hidden rounded-[7px] bg-muted">
        {segments.map((segment) => (
          <div
            key={`${segment.start}-${segment.mood}`}
            className="absolute inset-y-0 rounded-[3px]"
            style={{
              ...moodGradient(segment.mood),
              left: `${percent(segment.start)}%`,
              width: `max(3px, ${percent(segment.end) - percent(segment.start)}%)`
            }}
            data-forca-focus-segment={segment.mood}
          />
        ))}
        {openedAt.map((at) => (
          <div
            key={at}
            className="absolute inset-y-0 w-[3px] bg-amber-400/80"
            style={{ left: `${percent(at)}%` }}
            data-forca-focus-opened=""
          />
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[10.5px] text-muted-foreground">
        {labels.map((hour) => (
          <span
            key={hour}
            className="absolute -translate-x-1/2"
            style={{ left: `${percent(origin + (hour - from) * HOUR_MS)}%` }}
          >
            {`${hour}:00`}
          </span>
        ))}
      </div>
    </div>
  )
}
