import { describe, expect, it } from 'vitest'
import { DEFAULT_READING_LOOK, parseReadingLook, stepReadingSize } from './reading-look'

describe('parseReadingLook', () => {
  it('reads a stored look', () => {
    expect(
      parseReadingLook(JSON.stringify({ size: 22, font: 'sans', width: 'wide', theme: 'sepia' }))
    ).toEqual({ size: 22, font: 'sans', width: 'wide', theme: 'sepia' })
  })

  it('falls back field by field', () => {
    expect(parseReadingLook(JSON.stringify({ size: 3, font: 'comic', theme: 'dark' }))).toEqual({
      ...DEFAULT_READING_LOOK,
      theme: 'dark'
    })
    expect(parseReadingLook('{broken')).toEqual(DEFAULT_READING_LOOK)
    expect(parseReadingLook(null)).toEqual(DEFAULT_READING_LOOK)
  })
})

describe('stepReadingSize', () => {
  it('moves one size and stops at the ends', () => {
    expect(stepReadingSize(19, 1)).toBe(20)
    expect(stepReadingSize(19, -1)).toBe(18)
    expect(stepReadingSize(15, -1)).toBe(15)
    expect(stepReadingSize(24, 1)).toBe(24)
  })
})
