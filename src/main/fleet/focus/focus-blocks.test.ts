import { describe, expect, it } from 'vitest'
import { decideFocusRequest, focusBlocksActive, setFocusBlockedSites } from './focus-blocks'

describe('focus blocks', () => {
  it('cancels pages of blocked sites and nothing else', () => {
    expect(setFocusBlockedSites(['youtube.com', 'x.com/home', 42])).toBe(true)
    expect(setFocusBlockedSites(['x.com/home', 'youtube.com'])).toBe(false)
    expect(focusBlocksActive()).toBe(true)
    const page = (url: string) => decideFocusRequest({ resourceType: 'mainFrame', url })
    expect(page('https://www.youtube.com/watch?v=1')).toEqual({ cancel: true })
    expect(page('https://x.com/home')).toEqual({ cancel: true })
    expect(page('https://x.com/settings')).toBeNull()
    expect(
      decideFocusRequest({ resourceType: 'image', url: 'https://youtube.com/a.png' })
    ).toBeNull()
  })

  it('lets everything through once the list is empty', () => {
    expect(setFocusBlockedSites('nonsense')).toBe(true)
    expect(focusBlocksActive()).toBe(false)
    expect(
      decideFocusRequest({ resourceType: 'mainFrame', url: 'https://youtube.com/' })
    ).toBeNull()
  })
})
