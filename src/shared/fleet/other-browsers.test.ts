import { describe, expect, it } from 'vitest'
import { MAC_BROWSERS, openInAppArgs, openableUrl } from './other-browsers'

describe('other browsers (LOCAL-283)', () => {
  it('builds `open -a <app> <url>` for an http page', () => {
    expect(openInAppArgs('/Applications/Safari.app', 'http://localhost:5173/a?b=1')).toEqual([
      '-a',
      '/Applications/Safari.app',
      'http://localhost:5173/a?b=1'
    ])
  })

  it('refuses addresses that are not http(s)', () => {
    expect(openInAppArgs('/Applications/Safari.app', 'file:///etc/passwd')).toBeNull()
    expect(openInAppArgs('/Applications/Safari.app', '-n')).toBeNull()
    expect(openableUrl('javascript:alert(1)')).toBeNull()
    expect(openableUrl('https://example.com')).toBe('https://example.com/')
  })

  it('has unique ids and app bundles', () => {
    expect(new Set(MAC_BROWSERS.map((b) => b.id)).size).toBe(MAC_BROWSERS.length)
    expect(MAC_BROWSERS.every((b) => b.bundle.endsWith('.app'))).toBe(true)
  })
})
