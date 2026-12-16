import { describe, expect, it } from 'vitest'
import {
  blockIndexAt,
  minutesLeft,
  pageScrollForView,
  readMinutes,
  readingProgress,
  viewBlockForPage
} from './reading-math'

describe('blockIndexAt', () => {
  it('finds the block starting lowest at or above the line', () => {
    expect(blockIndexAt([0, 100, 200, 300], 250)).toBe(2)
    expect(blockIndexAt([0, 100, 200, 300], 300)).toBe(3)
    expect(blockIndexAt([50, 100], 10)).toBe(-1)
  })

  it('works when tops are out of order', () => {
    expect(blockIndexAt([0, 400, 150, 220], 300)).toBe(3)
  })
})

describe('scroll mapping', () => {
  const pageTops = [120, 600, 1400, 2200]
  const viewOffsets = [300, 700, 1300, 1900]

  it('opens at the title near the page top, else at the block being read', () => {
    expect(viewBlockForPage(pageTops, 0)).toBe(-1)
    expect(viewBlockForPage(pageTops, 1500)).toBe(2)
  })

  it('leaves to the block at the reading line, or to the page top', () => {
    expect(pageScrollForView(pageTops, viewOffsets, 10, 32)).toBe(0)
    expect(pageScrollForView(pageTops, viewOffsets, 1300 - 32, 32)).toBe(1400)
    expect(pageScrollForView(pageTops, viewOffsets, 1500, 32)).toBe(1400)
  })

  it('goes there and back to the same block', () => {
    const index = viewBlockForPage(pageTops, 1500)
    const viewScroll = (viewOffsets[index] ?? 0) - 32
    expect(pageScrollForView(pageTops, viewOffsets, viewScroll, 32)).toBe(pageTops[index])
    expect(viewBlockForPage(pageTops, pageTops[index] ?? 0)).toBe(index)
  })
})

describe('time and progress', () => {
  it('reads at least a minute', () => {
    expect(readMinutes(0)).toBe(1)
    expect(readMinutes(230 * 6)).toBe(6)
  })

  it('measures progress within the scroll range', () => {
    expect(readingProgress(0, 2000, 500)).toBe(0)
    expect(readingProgress(750, 2000, 500)).toBe(0.5)
    expect(readingProgress(9999, 2000, 500)).toBe(1)
    expect(readingProgress(0, 400, 500)).toBe(1)
  })

  it('counts minutes left, and none once read', () => {
    expect(minutesLeft(2300, 0)).toBe(10)
    expect(minutesLeft(2300, 0.38)).toBe(7)
    expect(minutesLeft(2300, 1)).toBe(0)
    expect(minutesLeft(10, 0.5)).toBe(1)
  })
})
