import { describe, expect, it } from 'vitest'
import { FIT, MAX_SCALE, wheelFactor, zoomAt } from './reading-lightbox-zoom'

describe('viewer zoom', () => {
  const center = { x: 500, y: 400 }

  it('keeps the point under the pointer still', () => {
    const pointer = { x: 700, y: 300 }
    const zoom = zoomAt(FIT, 2, pointer, center)
    expect(zoom.scale).toBe(2)
    // The picture point at (+200, -100) from the center is now 400, -200 away, moved back by x, y.
    expect(center.x + zoom.x + 2 * (pointer.x - center.x)).toBe(pointer.x)
    expect(center.y + zoom.y + 2 * (pointer.y - center.y)).toBe(pointer.y)
  })

  it('zooming at the center does not move the picture', () => {
    expect(zoomAt(FIT, 3, center, center)).toEqual({ scale: 3, x: 0, y: 0 })
  })

  it('stays between the fit and the largest size', () => {
    expect(zoomAt({ scale: 2, x: 40, y: -10 }, 0.1, center, center)).toEqual(FIT)
    expect(zoomAt(FIT, 100, center, center).scale).toBe(MAX_SCALE)
  })

  it('a wheel turn up grows, down shrinks; a pinch counts more', () => {
    expect(wheelFactor(-100, false)).toBeGreaterThan(1)
    expect(wheelFactor(100, false)).toBeLessThan(1)
    expect(wheelFactor(-10, true)).toBeGreaterThan(wheelFactor(-10, false))
    // One big jump from a fast wheel is capped.
    expect(wheelFactor(-5000, false)).toBe(wheelFactor(-200, false))
  })
})
