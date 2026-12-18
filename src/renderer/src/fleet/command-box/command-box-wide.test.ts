import { describe, expect, it } from 'vitest'
import { commandBoxComposerKey } from './command-box-composer-keys'
import { widePlace } from './command-box-wide-place'

const esc = { key: 'Escape', shiftKey: false, altKey: false, metaKey: false, ctrlKey: false }

describe('the wide command box', () => {
  it('sits centred over the main pane, right of the sidebar', () => {
    const place = widePlace({ top: 40, right: 300 }, { width: 1500, height: 900 })
    expect(place.width).toBe(760)
    expect(place.left).toBe(300 + (1200 - 760) / 2)
    expect(place.top).toBe(40 + 96)
    expect(place.room).toBe(900 - 136 - 48)
  })

  it('shrinks to fit a smaller main pane', () => {
    const place = widePlace({ top: 0, right: 300 }, { width: 900, height: 600 })
    expect(place.width).toBe(600 - 64)
    expect(place.left).toBe(300 + 32)
    expect(place.top).toBe(72)
  })

  it('centres on the whole window when the main pane is too narrow', () => {
    const place = widePlace({ top: 0, right: 500 }, { width: 900, height: 600 })
    expect(place.left).toBe(70)
    expect(place.width).toBe(760)
  })

  it('Esc puts the wide box back in the sidebar, text or not', () => {
    const base = { pickerOpen: false, message: true, mac: true }
    expect(commandBoxComposerKey(esc, { ...base, text: 'fix it', wide: true })).toBe('narrow')
    expect(commandBoxComposerKey(esc, { ...base, text: '', wide: true })).toBe('narrow')
    expect(commandBoxComposerKey(esc, { ...base, text: 'fix it', wide: false })).toBe('clear')
    // An open @ or / menu keeps Esc for itself.
    expect(commandBoxComposerKey(esc, { ...base, pickerOpen: true, text: 'x', wide: true })).toBe(
      'composer'
    )
  })
})
