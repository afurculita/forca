import { describe, expect, it, vi } from 'vitest'
import { claimShownPeek, releaseShownPeek } from './single-shown-peek'

describe('single shown peek', () => {
  it('closes the card shown before when another opens', () => {
    const first = vi.fn()
    const second = vi.fn()
    claimShownPeek(first)
    claimShownPeek(second)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
    releaseShownPeek(second)
  })

  it('does not close a card that already closed itself', () => {
    const first = vi.fn()
    const second = vi.fn()
    claimShownPeek(first)
    releaseShownPeek(first)
    claimShownPeek(second)
    expect(first).not.toHaveBeenCalled()
    releaseShownPeek(second)
  })

  it('reopening the same card does not close it', () => {
    const only = vi.fn()
    claimShownPeek(only)
    claimShownPeek(only)
    expect(only).not.toHaveBeenCalled()
    releaseShownPeek(only)
  })
})
