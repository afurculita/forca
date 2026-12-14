import { useEffect, type RefObject } from 'react'
import { useForcaLook } from './forca-look-store'

/** Every tab pill gets this class while active (drop-indicator.ts getTabRootStateClasses). */
const ACTIVE_TAB_SELECTOR = '[data-active="true"].bg-pill-active-bg'
const LENS_CLASS = 'forca-tab-lens'
const HOST_ATTRIBUTE = 'data-forca-tab-lens'

export type LensBox = { x: number; y: number; width: number; height: number }

/** How long a slide runs; matches the transition in forca-look.css. */
const SLIDE_MS = 550

export function sameBox(a: LensBox, b: LensBox): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

/** Where the lens sits inside its host, from the two boxes on screen. */
export function lensBox(
  tab: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  host: Pick<DOMRectReadOnly, 'left' | 'top'>
): LensBox {
  return { x: tab.left - host.left, y: tab.top - host.top, width: tab.width, height: tab.height }
}

/** Puts the lens in `host` under the active tab of `strip` and keeps it there. Returns the cleanup. */
function mountTabLens(strip: HTMLElement, host: HTMLElement): () => void {
  const lens = document.createElement('span')
  lens.className = LENS_CLASS
  lens.setAttribute('aria-hidden', 'true')
  host.append(lens)

  let frame = 0
  let animateNext = false
  let placed = false
  let watchedTab: HTMLElement | null = null
  let last: LensBox | null = null
  let slidingUntil = 0

  const schedule = (animate: boolean): void => {
    animateNext = animateNext || animate
    if (frame === 0) {
      frame = requestAnimationFrame(place)
    }
  }
  const sizes = new ResizeObserver(() => schedule(false))
  const changes = new MutationObserver((records) => {
    schedule(records.some((record) => record.attributeName === 'data-active'))
  })
  const onScroll = (): void => schedule(false)

  function place(): void {
    frame = 0
    const tab = strip.querySelector<HTMLElement>(ACTIVE_TAB_SELECTOR)
    if (tab !== watchedTab) {
      if (watchedTab) {
        sizes.unobserve(watchedTab)
      }
      if (tab) {
        sizes.observe(tab)
      }
      watchedTab = tab
    }
    if (!tab) {
      host.removeAttribute(HOST_ATTRIBUTE)
      placed = false
      last = null
      return
    }
    const box = lensBox(tab.getBoundingClientRect(), host.getBoundingClientRect())
    const now = performance.now()
    // Why: only a tab switch slides; the first placement, scrolling and resizing jump straight there.
    // A resize that lands mid-slide (the new tab's close button appearing) keeps sliding, not jumping.
    const slide = placed && (animateNext || now < slidingUntil)
    animateNext = false
    if (last && sameBox(last, box)) {
      return
    }
    if (slide && now >= slidingUntil) {
      slidingUntil = now + SLIDE_MS
    }
    lens.style.transition = slide ? '' : 'none'
    lens.style.transform = `translate(${box.x}px, ${box.y}px)`
    lens.style.width = `${box.width}px`
    lens.style.height = `${box.height}px`
    last = box
    placed = true
    host.setAttribute(HOST_ATTRIBUTE, 'on')
  }

  sizes.observe(strip)
  changes.observe(strip, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-active']
  })
  strip.addEventListener('scroll', onScroll, { passive: true })
  place()

  return () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
    changes.disconnect()
    strip.removeEventListener('scroll', onScroll)
    lens.remove()
    host.removeAttribute(HOST_ATTRIBUTE)
  }
}

/**
 * Forca fork: in the Huecode look, one glass lens sits under the active tab and slides to the next
 * one. It lives beside the scroller, not in it, so the strip's own size observers never see it.
 * While a tab is dragged the lens steps aside and the tab paints its own background again.
 */
export function useForcaTabLens(
  stripRef: RefObject<HTMLDivElement | null>,
  dragging: boolean
): void {
  const on = useForcaLook((state) => state.look === 'huecode')
  useEffect(() => {
    const strip = stripRef.current
    const host = strip?.parentElement
    if (!on || dragging || !strip || !host) {
      return undefined
    }
    return mountTabLens(strip, host)
  }, [on, dragging, stripRef])
}
