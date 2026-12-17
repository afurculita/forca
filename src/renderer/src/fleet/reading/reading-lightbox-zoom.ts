// Forca fork: zoom in the image viewer with the mouse wheel and a trackpad pinch, like Wikiwand
// (fleet/plans/wikipedia.md, "Images"). The point under the pointer stays still while the picture
// grows; a zoomed picture is dragged around. A trackpad pinch reaches the page as a wheel event
// with ctrlKey set, so one handler serves both.
import { useEffect, useRef, useState } from 'react'

export type Zoom = { scale: number; x: number; y: number }
type Point = { x: number; y: number }

export const FIT: Zoom = { scale: 1, x: 0, y: 0 }
export const MAX_SCALE = 8

/**
 * The zoom after growing by `factor` at `pointer`, where `center` is the picture's center on
 * screen now. The picture point under the pointer stays under it. Never smaller than the fit.
 */
export function zoomAt(zoom: Zoom, factor: number, pointer: Point, center: Point): Zoom {
  const scale = Math.min(MAX_SCALE, Math.max(1, zoom.scale * factor))
  if (scale === 1) {
    return FIT
  }
  const keep = 1 - scale / zoom.scale
  return {
    scale,
    x: zoom.x + keep * (pointer.x - center.x),
    y: zoom.y + keep * (pointer.y - center.y)
  }
}

/** How much one wheel event grows the picture: a pinch moves in small steps, so it counts more. */
export function wheelFactor(deltaY: number, pinch: boolean): number {
  const step = Math.max(-200, Math.min(200, deltaY))
  return Math.exp(-step * (pinch ? 0.01 : 0.002))
}

/**
 * Wheel and pinch zoom on `stage`, applied to `picture`. Starts again at the fit when `reset`
 * changes (another picture, or Z). Off while `on` is false.
 */
export function useWheelZoom(
  stage: React.RefObject<HTMLElement | null>,
  picture: React.RefObject<HTMLElement | null>,
  on: boolean,
  reset: string
): {
  zoom: Zoom
  fit: () => void
  /** True once, right after a drag, so the click that ends it does nothing. */
  dragged: () => boolean
  onPointerDown: (event: React.PointerEvent<HTMLElement>) => void
  onPointerMove: (event: React.PointerEvent<HTMLElement>) => void
  onPointerUp: (event: React.PointerEvent<HTMLElement>) => void
} {
  const [state, setState] = useState<{ key: string; zoom: Zoom }>({ key: reset, zoom: FIT })
  const zoom = state.key === reset ? state.zoom : FIT
  const drag = useRef<{ from: Point; start: Zoom; moved: boolean } | null>(null)
  const justDragged = useRef(false)

  useEffect(() => {
    const area = stage.current
    if (!area || !on) {
      return
    }
    const onWheel = (event: WheelEvent): void => {
      const box = picture.current?.getBoundingClientRect()
      if (!box || event.deltaY === 0) {
        return
      }
      // The viewer owns the wheel: no page scroll, and no window zoom on a pinch.
      event.preventDefault()
      const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      const factor = wheelFactor(event.deltaY, event.ctrlKey)
      const pointer = { x: event.clientX, y: event.clientY }
      setState((now) => ({
        key: reset,
        zoom: zoomAt(now.key === reset ? now.zoom : FIT, factor, pointer, center)
      }))
    }
    area.addEventListener('wheel', onWheel, { passive: false })
    return () => area.removeEventListener('wheel', onWheel)
  }, [stage, picture, on, reset])

  return {
    zoom,
    fit: () => setState({ key: reset, zoom: FIT }),
    dragged: () => {
      const was = justDragged.current
      justDragged.current = false
      return was
    },
    onPointerDown: (event) => {
      if (zoom.scale === 1 || event.button !== 0) {
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { from: { x: event.clientX, y: event.clientY }, start: zoom, moved: false }
    },
    onPointerMove: (event) => {
      const now = drag.current
      if (!now) {
        return
      }
      const dx = event.clientX - now.from.x
      const dy = event.clientY - now.from.y
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        now.moved = true
      }
      setState({ key: reset, zoom: { ...now.start, x: now.start.x + dx, y: now.start.y + dy } })
    },
    onPointerUp: (event) => {
      const now = drag.current
      drag.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      justDragged.current = !!now?.moved
    }
  }
}
