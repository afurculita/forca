import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { pruneLayout, realSplitPath } from './drawn-split-paths'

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
