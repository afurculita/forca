import { describe, expect, it } from 'vitest'
import { isLocalPageUrl, localPageAddress } from './local-pages'

describe('localPageAddress', () => {
  it('reads loopback, .localhost and .local pages', () => {
    expect(localPageAddress('http://localhost:3000/a')).toEqual({
      host: 'localhost',
      port: 3000,
      kind: 'loopback'
    })
    expect(localPageAddress('http://[::1]:8080/')).toEqual({
      host: '::1',
      port: 8080,
      kind: 'loopback'
    })
    expect(localPageAddress('http://feat.app.localhost:4000/')).toEqual({
      host: 'feat.app.localhost',
      port: 4000,
      kind: 'localhost-name'
    })
    expect(localPageAddress('https://myapp.local/')).toEqual({
      host: 'myapp.local',
      port: 443,
      kind: 'local-name'
    })
    expect(localPageAddress('http://Studio.Local/')).toEqual({
      host: 'studio.local',
      port: 80,
      kind: 'local-name'
    })
  })
  it('rejects the web and non-web pages', () => {
    expect(localPageAddress('https://example.com/')).toBeNull()
    expect(localPageAddress('https://local.example.com/')).toBeNull()
    expect(localPageAddress('http://example.localdomain/')).toBeNull()
    expect(localPageAddress('file:///tmp/a.html')).toBeNull()
    expect(isLocalPageUrl('not a url')).toBe(false)
  })
})
