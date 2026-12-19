import { describe, expect, it } from 'vitest'
import { miniAutoStep } from './mini-player-auto-model'

const shown =
  (...ids: string[]) =>
  (pageId: string): boolean =>
    ids.includes(pageId)

describe('miniAutoStep', () => {
  it('remembers a playing page while it is on screen, and opens nothing yet', () => {
    const step = miniAutoStep({
      playing: ['a'],
      onScreen: shown('a'),
      seen: new Set(),
      target: null
    })
    expect([...step.seen]).toEqual(['a'])
    expect(step.open).toBeNull()
    expect(step.close).toBe(false)
  })

  it('opens the mini player when a page seen playing leaves the screen', () => {
    const step = miniAutoStep({
      playing: ['a'],
      onScreen: shown(),
      seen: new Set(['a']),
      target: null
    })
    expect(step.open).toBe('a')
  })

  it('opens nothing for a page that started playing off screen', () => {
    const step = miniAutoStep({ playing: ['a'], onScreen: shown(), seen: new Set(), target: null })
    expect(step.open).toBeNull()
  })

  it('forgets a page that paused, so leaving it opens nothing', () => {
    const step = miniAutoStep({
      playing: [],
      onScreen: shown(),
      seen: new Set(['a']),
      target: null
    })
    expect(step.seen.size).toBe(0)
    expect(step.open).toBeNull()
  })

  it('picks the newest page when two left the screen', () => {
    const step = miniAutoStep({
      playing: ['b', 'a'],
      onScreen: shown(),
      seen: new Set(['a', 'b']),
      target: null
    })
    expect(step.open).toBe('b')
  })

  it('opens nothing while the mini player already shows', () => {
    const step = miniAutoStep({
      playing: ['a'],
      onScreen: shown(),
      seen: new Set(['a']),
      target: { pageId: 'b', auto: false }
    })
    expect(step.open).toBeNull()
  })

  it('closes a mini player that opened by itself once its page is back on screen', () => {
    const step = miniAutoStep({
      playing: ['a'],
      onScreen: shown('a'),
      seen: new Set(),
      target: { pageId: 'a', auto: true }
    })
    expect(step.close).toBe(true)
  })

  it('keeps a mini player the person opened, even on its page', () => {
    const step = miniAutoStep({
      playing: ['a'],
      onScreen: shown('a'),
      seen: new Set(),
      target: { pageId: 'a', auto: false }
    })
    expect(step.close).toBe(false)
  })
})
