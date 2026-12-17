import { describe, expect, it } from 'vitest'
import {
  addLooseLink,
  dropLooseTab,
  hasLooseChildren,
  looseDescendants,
  looseTreeRows,
  looseTrees,
  parseLooseLinks,
  takeLooseBranch,
  type LooseLinks
} from './loose-tree-model'

const tree = (...links: [string, string][]): LooseLinks =>
  links.reduce<LooseLinks>((acc, [id, from], i) => addLooseLink(acc, id, from, i + 1), {})

describe('loose trees', () => {
  it('records parents and refuses loops', () => {
    const loose = tree(['b', 'a'], ['c', 'b'])
    expect(addLooseLink(loose, 'a', 'c', 9)).toBe(loose)
    expect(addLooseLink(loose, 'a', 'a', 9)).toBe(loose)
    expect(looseDescendants(loose, 'a').sort()).toEqual(['b', 'c'])
  })

  it('hands a branch to a chat, parents first', () => {
    const loose = tree(['b', 'a'], ['c', 'b'], ['d', 'a'], ['a', 'r'], ['x', 'r'])
    expect(hasLooseChildren(loose, 'a')).toBe(true)
    expect(hasLooseChildren(loose, 'c')).toBe(false)
    const { taken, rest } = takeLooseBranch(loose, 'a')
    expect(taken).toEqual([
      { tabId: 'b', from: 'a', at: 1 },
      { tabId: 'd', from: 'a', at: 3 },
      { tabId: 'c', from: 'b', at: 2 }
    ])
    // The root leaves its own parent too; the rest of r's tree stays.
    expect(rest).toEqual({ x: { from: 'r', at: 5 } })
    expect(takeLooseBranch(loose, 'zz').rest).toBe(loose)
  })

  it('moves children up when a view leaves', () => {
    const loose = tree(['b', 'a'], ['c', 'b'], ['d', 'a'])
    expect(dropLooseTab(loose, 'b')).toEqual({ c: { from: 'a', at: 2 }, d: { from: 'a', at: 3 } })
    // The root leaves: its children become roots of their own.
    expect(dropLooseTab(loose, 'a')).toEqual({ c: { from: 'b', at: 2 } })
    expect(dropLooseTab(loose, 'zz')).toBe(loose)
  })

  it('builds the Tabs list trees under the nearest listed ancestor', () => {
    const loose = tree(['b', 'a'], ['c', 'b'], ['d', 'a'])
    // `b` is not listed (a chat owns it), so `c` goes under `a`.
    const { top, children } = looseTrees(loose, ['d', 'x', 'a', 'c'])
    expect(top).toEqual(['x', 'a'])
    expect(looseTreeRows(children.get('a') ?? [])).toEqual([
      { tabId: 'c', depth: 0 },
      { tabId: 'd', depth: 0 }
    ])
  })

  it('keeps the parsed links that are well formed', () => {
    expect(
      parseLooseLinks({ w: { a: { from: 'b', at: 1 }, bad: { from: 3 } }, junk: 'x' })
    ).toEqual({ w: { a: { from: 'b', at: 1 } } })
  })
})
