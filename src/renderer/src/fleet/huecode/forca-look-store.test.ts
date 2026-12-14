import { describe, expect, it } from 'vitest'
import { applyForcaLook, parseForcaLook } from './forca-look-store'
import { lensBox, sameBox } from './use-forca-tab-lens'

describe('parseForcaLook', () => {
  it('reads a saved Huecode look', () => {
    expect(parseForcaLook('{"look":"huecode"}')).toBe('huecode')
  })

  it('falls back to classic for missing, broken or unknown values', () => {
    expect(parseForcaLook(null)).toBe('classic')
    expect(parseForcaLook('')).toBe('classic')
    expect(parseForcaLook('{not json')).toBe('classic')
    expect(parseForcaLook('{"look":"neon"}')).toBe('classic')
    expect(parseForcaLook('"huecode"')).toBe('classic')
  })
})

describe('applyForcaLook', () => {
  it('sets and clears the data attribute', () => {
    const dataset: DOMStringMap = {}
    const root = { dataset }
    applyForcaLook('huecode', root)
    expect(root.dataset.forcaLook).toBe('huecode')
    applyForcaLook('classic', root)
    expect(root.dataset.forcaLook).toBeUndefined()
  })
})

describe('lensBox', () => {
  it('places the lens over the tab, measured from the host', () => {
    expect(lensBox({ left: 140, top: 12, width: 96, height: 26 }, { left: 100, top: 8 })).toEqual({
      x: 40,
      y: 4,
      width: 96,
      height: 26
    })
  })
})

describe('sameBox', () => {
  it('tells an unchanged lens from a moved one', () => {
    const box = { x: 6, y: 0, width: 88, height: 26 }
    expect(sameBox(box, { ...box })).toBe(true)
    expect(sameBox(box, { ...box, x: 100 })).toBe(false)
  })
})
