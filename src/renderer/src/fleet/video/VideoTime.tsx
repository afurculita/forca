// Forca fork: a time in the video panel; clicking it jumps the video there. In lists it is a quiet
// right-aligned number in the time column; inside a sentence it reads as a link.
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { seekVideo } from './video-actions'

const COLUMN =
  'mr-3 inline-flex w-9 shrink-0 justify-end rounded-sm text-[11.5px] text-muted-foreground tabular-nums hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const INLINE =
  'rounded-sm font-medium text-foreground tabular-nums underline decoration-muted-foreground/50 underline-offset-2 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function VideoTime({
  pageId,
  seconds,
  inline = false
}: {
  pageId: string
  seconds: number
  /** Inside running text instead of the time column. */
  inline?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-video-time={seconds}
      onClick={(event) => {
        event.stopPropagation()
        seekVideo(pageId, seconds)
      }}
      className={inline ? INLINE : COLUMN}
    >
      {formatVideoTime(seconds)}
    </button>
  )
}
