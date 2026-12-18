import { describe, expect, it } from 'vitest'
import { startBoxPickFor } from './start-box-pick'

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
