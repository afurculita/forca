// Forca fork: a page gets its mouse moves when it draws its next frame. A hidden tab draws about
// one frame a second, and a page that draws none waits 5 s, so `hover` and `mouse move` took that
// long. Chromium's renderer hands over its queued moves, in order, as soon as an input event that
// is not a move arrives behind them. A "mouse enter" event is one: the page does nothing with it
// and fires no DOM event for it (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'

// The move can reach the renderer a little after this call returns (focus and input guards
// answer first), so the nudge is repeated until the move is answered.
const NUDGE_AGAIN_MS = [4, 12, 30, 60]

type NudgedGuest = Pick<WebContents, 'isDestroyed' | 'sendInputEvent'>

function nudge(guest: NudgedGuest, x: number, y: number): void {
  try {
    if (!guest.isDestroyed()) {
      // Why the move's own point: nothing reads it today, and it is the one point that cannot
      // disagree with where the pointer now is.
      guest.sendInputEvent({ type: 'mouseEnter', x, y })
    }
  } catch {
    // A guest going away mid-call has no move left to deliver.
  }
}

/**
 * Makes the page handle a root-session mouse move now. `sent` is the move's own CDP reply, which
 * Chromium gives once the page has handled it. Frame sessions and other events are left alone.
 * A move over a cross-site frame is not sped up: the nudge reaches the top page's process only.
 */
export function deliverPointerMoveNow(
  guest: NudgedGuest,
  method: string,
  params: Record<string, unknown> | undefined,
  sessionId: string | undefined,
  sent: Promise<unknown>
): void {
  if (
    method !== 'Input.dispatchMouseEvent' ||
    params?.type !== 'mouseMoved' ||
    sessionId !== undefined
  ) {
    return
  }
  const { x, y } = params
  if (typeof x !== 'number' || typeof y !== 'number') {
    return
  }
  const point = { x: Math.round(x), y: Math.round(y) }
  nudge(guest, point.x, point.y)
  const timers = NUDGE_AGAIN_MS.map((ms) => setTimeout(() => nudge(guest, point.x, point.y), ms))
  const stop = (): void => timers.forEach((timer) => clearTimeout(timer))
  sent.then(stop, stop)
}
