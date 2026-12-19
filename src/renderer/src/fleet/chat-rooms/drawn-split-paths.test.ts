import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  cardSplitLayout,
  isCardSplit,
  pruneLayout,
  realSplitPath,
  splitCards
} from './drawn-split-paths'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })

describe('a layout drawn without some panes', () => {
  // L | (R above (B | C))
  const inner: TabGroupLayoutNode = {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.5,
    first: leaf('B'),
    second: leaf('C')
  }
  const layout: TabGroupLayoutNode = {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.4,
    first: leaf('L'),
    second: { type: 'split', direction: 'vertical', ratio: 0.7, first: leaf('R'), second: inner }
  }

  it('draws a split with a hidden half as its other half', () => {
    expect(pruneLayout(layout, new Set(['C']))).toEqual({
      ...layout,
      second: {
        type: 'split',
        direction: 'vertical',
        ratio: 0.7,
        first: leaf('R'),
        second: leaf('B')
      }
    })
    expect(pruneLayout(layout, new Set(['B', 'C']))).toEqual({ ...layout, second: leaf('R') })
    expect(pruneLayout(leaf('L'), new Set(['L']))).toBeNull()
  })

  it('keeps the layout as it is when nothing is hidden', () => {
    expect(pruneLayout(layout, new Set())).toBe(layout)
  })

  it('remembers where each drawn split sits in the real layout, for its divider', () => {
    // R hidden: the B | C split is drawn one level up but still resizes `second.second`.
    const drawn = pruneLayout(layout, new Set(['R']))
    expect(drawn?.type).toBe('split')
    if (drawn?.type !== 'split') {
      return
    }
    expect(drawn.second).toBe(inner)
    expect(realSplitPath(drawn.second)).toBe('second.second')
    expect(realSplitPath(drawn)).toBe('')
  })
})

describe("an outside split's cards", () => {
  const room: TabGroupLayoutNode = {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.38,
    first: leaf('L'),
    second: leaf('R')
  }

  it('joins the cards in order, each the same size, with no real place for the joins', () => {
    const drawn = cardSplitLayout(
      [
        { node: room, path: 'second' },
        { node: leaf('site'), path: '' },
        { node: leaf('db'), path: '' }
      ],
      'row'
    )
    expect(drawn).not.toBeNull()
    if (!drawn || drawn.type !== 'split') {
      return
    }
    expect(isCardSplit(drawn)).toBe(true)
    expect(drawn.direction).toBe('horizontal')
    expect(drawn.ratio).toBeCloseTo(1 / 3)
    const cards = splitCards(drawn)
    expect(cards).toHaveLength(3)
    // The room keeps its own split, at its real place, so its divider still saves there.
    expect(cards[0]).not.toBe(room)
    expect(cards[0]).toMatchObject({ first: leaf('L'), second: leaf('R'), ratio: 0.38 })
    expect(realSplitPath(cards[0])).toBe('second')
    expect(isCardSplit(cards[0])).toBe(false)
    expect(realSplitPath(drawn)).toBeUndefined()
    expect(cards.slice(1)).toEqual([leaf('site'), leaf('db')])
  })

  it('stacks one above the other, and is one card alone', () => {
    const drawn = cardSplitLayout(
      [
        { node: leaf('a'), path: '' },
        { node: leaf('b'), path: '' }
      ],
      'column'
    )
    expect(drawn?.type === 'split' && drawn.direction).toBe('vertical')
    expect(cardSplitLayout([{ node: leaf('a'), path: '' }], 'row')).toEqual(leaf('a'))
    expect(cardSplitLayout([], 'row')).toBeNull()
  })
})
