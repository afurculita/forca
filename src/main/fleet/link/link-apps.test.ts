import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getApplicationNameForProtocol: () => '' },
  shell: { openExternal: vi.fn() }
}))

const { expandShortLink, isAppLink, slackTeamsFrom } = await import('./link-apps')

describe('slackTeamsFrom', () => {
  it("reads workspace ids by address name from Slack's root state", () => {
    expect(
      slackTeamsFrom({
        workspaces: {
          T029ADFQF: { id: 'T029ADFQF', domain: 'Acme', url: 'https://acme.slack.com/' },
          bad: { id: 'not-an-id', domain: 'x' },
          other: 'nope'
        }
      })
    ).toEqual({ acme: 'T029ADFQF' })
    expect(slackTeamsFrom(null)).toEqual({})
  })
})

describe('isAppLink', () => {
  it('allows only the Zoom, Figma and Slack schemes', () => {
    expect(isAppLink('zoommtg://zoom.us/join?confno=1')).toBe(true)
    expect(isAppLink('slack://channel?team=T1&id=C1')).toBe(true)
    expect(isAppLink('figma://file/KEY')).toBe(true)
    expect(isAppLink('file:///etc/passwd')).toBe(false)
    expect(isAppLink('https://zoom.us/j/1')).toBe(false)
  })
})

describe('expandShortLink', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const redirects = (hops: Record<string, string>) =>
    vi.fn(async (url: string) => {
      const location = hops[url]
      return new Response(null, location ? { status: 301, headers: { location } } : { status: 200 })
    })

  it('follows short links until the real address', () => {
    const fetchMock = redirects({
      'https://bit.ly/abc': 'https://t.co/xyz',
      'https://t.co/xyz': 'https://linear.app/acme/issue/ENG-1'
    })
    vi.stubGlobal('fetch', fetchMock)
    return expect(expandShortLink('https://bit.ly/abc')).resolves.toBe(
      'https://linear.app/acme/issue/ENG-1'
    )
  })

  it('leaves other links alone without asking the network', async () => {
    const fetchMock = redirects({})
    vi.stubGlobal('fetch', fetchMock)
    await expect(expandShortLink('https://example.com/a')).resolves.toBe('https://example.com/a')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('keeps the short link when the network fails, and refuses non-web targets', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      })
    )
    await expect(expandShortLink('https://bit.ly/abc')).resolves.toBe('https://bit.ly/abc')
    vi.stubGlobal('fetch', redirects({ 'https://bit.ly/abc': 'javascript:alert(1)' }))
    await expect(expandShortLink('https://bit.ly/abc')).resolves.toBe('https://bit.ly/abc')
  })
})
