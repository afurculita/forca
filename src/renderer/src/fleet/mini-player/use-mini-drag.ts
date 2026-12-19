// Forca fork: drag the mini player by any part of it (fleet/plans/media-player.md, step 4). Main
// moves the window, and the video window joined to it, so this only sends screen points. A press
// that moves less than a few points stays a click.
import { useEffect } from 'react'

const THRESHOLD = 4
/** Parts that use the mouse themselves. */
const NOT_HANDLES = '[role="slider"], [data-mini-track], input, select, textarea'

export function useMiniDrag(): void {
  useEffect(() => {
    const api = window.api.fleet?.miniPlayer
    if (!api) {
      return
    }
    let press: { id: number; x: number; y: number; target: Element } | null = null
    let dragging = false

    const swallowClick = (event: MouseEvent): void => {
      event.preventDefault()
      event.stopPropagation()
    }
    const onDown = (event: PointerEvent): void => {
      const target = event.target
      if (
        event.button !== 0 ||
        !(target instanceof Element) ||
        target.closest(NOT_HANDLES) ||
        !target.closest('[data-mini-shell]')
      ) {
        return
      }
      window.removeEventListener('click', swallowClick, true)
      press = { id: event.pointerId, x: event.screenX, y: event.screenY, target }
      dragging = false
    }
    const onMove = (event: PointerEvent): void => {
      if (!press || event.pointerId !== press.id) {
        return
      }
      if (!dragging) {
        if (Math.hypot(event.screenX - press.x, event.screenY - press.y) < THRESHOLD) {
          return
        }
        dragging = true
        // Why: the window moves under the mouse; capture keeps the moves coming.
        press.target.setPointerCapture(event.pointerId)
        api.drag({ phase: 'start', x: press.x, y: press.y })
      }
      api.drag({ phase: 'move', x: event.screenX, y: event.screenY })
    }
    const onUp = (event: PointerEvent): void => {
      if (!press || event.pointerId !== press.id) {
        return
      }
      if (dragging) {
        api.drag({ phase: 'end', x: event.screenX, y: event.screenY })
        // The click that ends a drag must not press the button under the mouse.
        // A press with no click after it is cleared by the next press.
        window.addEventListener('click', swallowClick, { capture: true, once: true })
      }
      press = null
      dragging = false
    }

    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointermove', onMove, true)
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('pointercancel', onUp, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('pointercancel', onUp, true)
      window.removeEventListener('click', swallowClick, true)
    }
  }, [])
}
