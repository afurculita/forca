// Forca fork: a time chip in the video panel; clicking it jumps the video there.
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { seekVideo } from './video-actions'

export function VideoTime({
  pageId,
  seconds
}: {
  pageId: string
  seconds: number
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-video-time={seconds}
      onClick={(event) => {
        event.stopPropagation()
        seekVideo(pageId, seconds)
      }}
      className="mr-1.5 inline-flex shrink-0 rounded bg-muted px-1 font-mono text-[11px] leading-[18px] text-foreground tabular-nums hover:bg-accent hover:text-accent-foreground"
    >
      {formatVideoTime(seconds)}
    </button>
  )
}
