import { describe, expect, it } from 'vitest'
import { paneDropOffer, zoneAt } from './pane-drop-model'

describe('zoneAt', () => {
  it('splits the side the pointer is near', () => {
    expect(zoneAt(0.1, 0.5, true)).toBe('left')
    expect(zoneAt(0.9, 0.5, true)).toBe('right')
    expect(zoneAt(0.5, 0.1, true)).toBe('up')
    expect(zoneAt(0.5, 0.95, true)).toBe('down')
  })

  it('moves the tab in from the middle, or splits the nearest side when it cannot', () => {
    expect(zoneAt(0.5, 0.5, true)).toBe('center')
    expect(zoneAt(0.6, 0.5, false)).toBe('right')
  })

  it('picks the nearest edge in a corner', () => {
    expect(zoneAt(0.05, 0.2, true)).toBe('left')
    expect(zoneAt(0.2, 0.05, true)).toBe('up')
  })
})

describe('paneDropOffer', () => {
  it("offers no move into the tab's own pane, and a split only if the tab is not alone", () => {
    const own = { paneId: 'a', tabPaneId: 'a', paneTakesTab: true }
    expect(paneDropOffer({ ...own, tabsInTabPane: 1 })).toEqual({ center: false, edges: false })
    expect(paneDropOffer({ ...own, tabsInTabPane: 3 })).toEqual({ center: false, edges: true })
  })

  it('offers a move into another pane that takes the tab, and always a split', () => {
    const other = { paneId: 'b', tabPaneId: 'a', tabsInTabPane: 1 }
    expect(paneDropOffer({ ...other, paneTakesTab: true })).toEqual({ center: true, edges: true })
    expect(paneDropOffer({ ...other, paneTakesTab: false })).toEqual({ center: false, edges: true })
  })
})
