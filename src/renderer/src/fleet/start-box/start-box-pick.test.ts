import { describe, expect, it } from 'vitest'
import {
  isChildEnter,
  startBoxPickFor,
  closedBoxAskUntil,
  CLOSED_BOX_ASK_MS
} from './start-box-pick'

const keys = (altKey = false, metaKey = false, shiftKey = false) => ({ altKey, metaKey, shiftKey })

describe('startBoxPickFor', () => {
  it('plain Enter opens where the box says', () => {
    expect(startBoxPickFor(keys(), true)).toEqual({ newRoom: false, background: false })
  })

  it('⌥ or ⌘ starts a new room', () => {
    expect(startBoxPickFor(keys(true), true).newRoom).toBe(true)
    expect(startBoxPickFor(keys(false, true), true).newRoom).toBe(true)
  })

  it('⇧ opens in the background, but only from the search field or a result', () => {
    expect(startBoxPickFor(keys(false, false, true), true).background).toBe(true)
    expect(startBoxPickFor(keys(false, false, true), false).background).toBe(false)
  })
})

describe('isChildEnter', () => {
  const enter = (
    mods: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>>
  ) => ({
    key: 'Enter',
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...mods
  })

  it('is ⌃Enter on a Mac, and nothing else', () => {
    expect(isChildEnter(enter({ ctrlKey: true }), true)).toBe(true)
    expect(isChildEnter(enter({}), true)).toBe(false)
    expect(isChildEnter(enter({ metaKey: true }), true)).toBe(false)
    expect(isChildEnter(enter({ ctrlKey: true, shiftKey: true }), true)).toBe(false)
    expect(isChildEnter(enter({ ctrlKey: true, altKey: true }), true)).toBe(false)
    expect(isChildEnter({ ...enter({ ctrlKey: true }), key: 'a' }, true)).toBe(false)
  })

  it('is Ctrl+⇧+Enter elsewhere, where Ctrl+Enter sends', () => {
    expect(isChildEnter(enter({ ctrlKey: true }), false)).toBe(false)
    expect(isChildEnter(enter({ ctrlKey: true, shiftKey: true }), false)).toBe(true)
  })
})

describe('closedBoxAskUntil', () => {
  it('lets a pick wait only a moment for its tab once the box closed', () => {
    expect(closedBoxAskUntil(1_000)).toBe(1_000 + CLOSED_BOX_ASK_MS)
    expect(CLOSED_BOX_ASK_MS).toBeLessThan(15_000)
  })
})
