import { describe, expect, it } from 'vitest'
import {
  SCROLL_MARK,
  evenSplitRatios,
  leafPath,
  parseScrollReport,
  scrollToShareScript
} from './screen-sizes'

describe('screen sizes', () => {
  it('reads scroll reports and clamps them', () => {
    expect(parseScrollReport(`${SCROLL_MARK}0.5`)).toBe(0.5)
    expect(parseScrollReport(`${SCROLL_MARK}7`)).toBe(1)
    expect(parseScrollReport(`${SCROLL_MARK}nope`)).toBeNull()
    expect(parseScrollReport('hello')).toBeNull()
    expect(scrollToShareScript(0.25)).toContain('0.25 *')
  })

  it('finds the source pane and gives every pane the same width', () => {
    const leaf = (groupId: string) => ({ type: 'leaf' as const, groupId })
    const split = (
      first: Parameters<typeof leafPath>[0],
      second: Parameters<typeof leafPath>[0]
    ) => ({
      type: 'split' as const,
      direction: 'horizontal' as const,
      first,
      second
    })
    // An other pane on the left, then the page wrapped by three splits to its right.
    const layout = split(
      leaf('other'),
      split(split(split(leaf('page'), leaf('375')), leaf('768')), leaf('1440'))
    )
    const path = leafPath(layout, 'page')
    expect(path).toEqual(['second', 'first', 'first', 'first'])
    expect(leafPath(layout, 'missing')).toBeNull()
    expect(evenSplitRatios(path ?? [], 3)).toEqual([
      { nodePath: 'second', ratio: 3 / 4 },
      { nodePath: 'second.first', ratio: 2 / 3 },
      { nodePath: 'second.first.first', ratio: 1 / 2 }
    ])
    // Not wrapped as expected yet: nothing to set.
    expect(evenSplitRatios(['second'], 3)).toEqual([])
  })
})
