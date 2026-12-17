// Forca fork: where the video is playing, read four times a second while its panel is open and on
// screen (fleet/plans/youtube.md, step 1). Hidden panels and hidden windows cost nothing.
import { useEffect } from 'react'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { VIDEO_CLOCK_SCRIPT } from './video-guest-scripts'
import { runInVideoPage } from './video-actions'
import { useVideo } from './video-store'

const TICK_MS = 250

export function useVideoClock(pageId: string, panel: HTMLElement | null): void {
  useEffect(() => {
    if (!panel) {
      return
    }
    let busy = false
    const tick = (): void => {
      // offsetParent is null while the page's shell is hidden (another tab is showing).
      if (busy || panel.offsetParent === null) {
        return
      }
      busy = true
      void runInVideoPage(pageId, VIDEO_CLOCK_SCRIPT, 1000)
        .then((clock) => {
          if (Array.isArray(clock) && typeof clock[0] === 'number' && Number.isFinite(clock[0])) {
            useVideo.getState().setTime(pageId, Math.floor(clock[0]))
          }
        })
        .finally(() => {
          busy = false
        })
    }
    // The timer itself stops while the window is hidden.
    return installWindowVisibilityInterval({ run: tick, intervalMs: TICK_MS })
  }, [pageId, panel])
}
