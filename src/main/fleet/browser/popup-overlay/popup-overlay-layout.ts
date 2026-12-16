export type OverlayRect = { x: number; y: number; width: number; height: number }

export const POPUP_OVERLAY_HEADER_HEIGHT = 36
// The dimmed strip of the tab left around the card, so it reads as an overlay.
const MARGIN = 28
const NARROW_MARGIN = 10
const NARROW_BELOW = 480

/**
 * Places the popup card over its tab's page area: as big as the tab, less a margin that keeps
 * the dimmed tab visible around it. The size the page asked for is ignored; it was meant for a
 * separate window. `card` and `content` are in the window's coordinates; `cardInTab` is
 * relative to the tab.
 */
export function layoutPopupOverlay(tab: OverlayRect): {
  card: OverlayRect
  cardInTab: OverlayRect
  content: OverlayRect
} {
  const marginX = tab.width < NARROW_BELOW ? NARROW_MARGIN : MARGIN
  const marginY = tab.height < NARROW_BELOW ? NARROW_MARGIN : MARGIN
  const width = Math.max(1, Math.round(tab.width - 2 * marginX))
  const height = Math.max(POPUP_OVERLAY_HEADER_HEIGHT + 1, Math.round(tab.height - 2 * marginY))
  const cardInTab = {
    x: Math.round((tab.width - width) / 2),
    y: Math.round((tab.height - height) / 2),
    width,
    height
  }
  const card = {
    x: Math.round(tab.x) + cardInTab.x,
    y: Math.round(tab.y) + cardInTab.y,
    width,
    height
  }
  return {
    card,
    cardInTab,
    content: {
      x: card.x,
      y: card.y + POPUP_OVERLAY_HEADER_HEIGHT,
      width,
      height: height - POPUP_OVERLAY_HEADER_HEIGHT
    }
  }
}

/** Rounds a tab rect measured in the host page's CSS pixels to window pixels. */
export function tabRectInWindow(cssRect: OverlayRect, zoomFactor: number): OverlayRect {
  return {
    x: Math.round(cssRect.x * zoomFactor),
    y: Math.round(cssRect.y * zoomFactor),
    width: Math.round(cssRect.width * zoomFactor),
    height: Math.round(cssRect.height * zoomFactor)
  }
}

export function sameRect(a: OverlayRect | null, b: OverlayRect | null): boolean {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.x === b.x &&
      a.y === b.y &&
      a.width === b.width &&
      a.height === b.height)
  )
}
