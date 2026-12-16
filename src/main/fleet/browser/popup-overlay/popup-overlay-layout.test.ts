import { describe, expect, it } from 'vitest'
import { readPopupOverlayAction } from './popup-overlay-chrome'
import {
  layoutPopupOverlay,
  POPUP_OVERLAY_HEADER_HEIGHT,
  tabRectInWindow
} from './popup-overlay-layout'

const tab = { x: 100, y: 50, width: 1000, height: 800 }

describe('layoutPopupOverlay', () => {
  it('fills the tab, less a margin that shows the tab around it', () => {
    const { card, cardInTab, content } = layoutPopupOverlay(tab)
    expect(cardInTab).toEqual({ x: 28, y: 28, width: 944, height: 744 })
    expect(card).toEqual({ x: 128, y: 78, width: 944, height: 744 })
    expect(content).toEqual({
      x: 128,
      y: 78 + POPUP_OVERLAY_HEADER_HEIGHT,
      width: 944,
      height: 744 - POPUP_OVERLAY_HEADER_HEIGHT
    })
  })

  it('keeps a thin margin when the tab is small', () => {
    const { cardInTab } = layoutPopupOverlay({ x: 0, y: 0, width: 400, height: 300 })
    expect(cardInTab).toEqual({ x: 10, y: 10, width: 380, height: 280 })
  })
})

describe('tabRectInWindow', () => {
  it('scales the page rect by the window zoom', () => {
    expect(tabRectInWindow({ x: 10.4, y: 20, width: 100, height: 50.5 }, 1.25)).toEqual({
      x: 13,
      y: 25,
      width: 125,
      height: 63
    })
  })
})

describe('readPopupOverlayAction', () => {
  it('reads the button the user clicked', () => {
    expect(readPopupOverlayAction('forca-popup-overlay:tab:1712')).toBe('tab')
    expect(readPopupOverlayAction('forca-popup-overlay:close:1712')).toBe('close')
  })

  it('ignores any other title', () => {
    expect(readPopupOverlayAction('Sign in')).toBeNull()
    expect(readPopupOverlayAction('forca-popup-overlay:reload:1')).toBeNull()
  })
})
