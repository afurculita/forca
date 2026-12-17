import { describe, expect, it } from 'vitest'
import { cloudflaredArgs, lastErrorLine, parseTunnelUrl, readStartRequest } from './public-link'

describe('parseTunnelUrl', () => {
  it('reads the link from the quick tunnel banner', () => {
    const log = [
      '2026-12-17T10:00:00Z INF Requesting new quick Tunnel on trycloudflare.com...',
      '2026-12-17T10:00:01Z INF +--------------------------------------------------------+',
      '2026-12-17T10:00:01Z INF |  Your quick Tunnel has been created! Visit it at:      |',
      '2026-12-17T10:00:01Z INF |  https://Brave-Otter-Lamp-Nine.trycloudflare.com      |',
      '2026-12-17T10:00:01Z INF +--------------------------------------------------------+'
    ].join('\n')
    expect(parseTunnelUrl(log)).toBe('https://brave-otter-lamp-nine.trycloudflare.com')
  })

  it('ignores the API address in error lines', () => {
    expect(
      parseTunnelUrl(
        'ERR failed to request quick Tunnel: Post "https://api.trycloudflare.com/tunnel": dial tcp'
      )
    ).toBeNull()
  })

  it('ignores lookalike hosts and plain http', () => {
    expect(parseTunnelUrl('https://a-b.trycloudflare.com.evil.example')).toBe(
      'https://a-b.trycloudflare.com'
    )
    expect(parseTunnelUrl('http://a-b.trycloudflare.com')).toBeNull()
    expect(parseTunnelUrl('nothing yet')).toBeNull()
  })
})

describe('readStartRequest', () => {
  it('accepts a port, protocol and an offered duration', () => {
    expect(readStartRequest({ port: 3000, protocol: 'http', minutes: 60 })).toEqual({
      port: 3000,
      protocol: 'http',
      minutes: 60
    })
  })

  it('rejects bad ports, protocols and durations', () => {
    expect(readStartRequest({ port: 0, protocol: 'http', minutes: 60 })).toBeNull()
    expect(readStartRequest({ port: 70_000, protocol: 'http', minutes: 60 })).toBeNull()
    expect(readStartRequest({ port: 3000, protocol: 'file', minutes: 60 })).toBeNull()
    expect(readStartRequest({ port: 3000, protocol: 'http', minutes: 9999 })).toBeNull()
    expect(readStartRequest('3000')).toBeNull()
  })
})

describe('cloudflaredArgs', () => {
  it('points the tunnel at localhost with its host header', () => {
    expect(cloudflaredArgs(5173, 'http')).toEqual([
      'tunnel',
      '--no-autoupdate',
      '--grace-period',
      '1s',
      '--url',
      'http://localhost:5173',
      '--http-host-header',
      'localhost:5173'
    ])
    expect(cloudflaredArgs(8443, 'https')).toContain('--no-tls-verify')
  })
})

describe('lastErrorLine', () => {
  it('keeps the last error without its time and level', () => {
    const log = [
      '2026-12-17T10:00:00Z INF Starting',
      '2026-12-17T10:00:01Z ERR failed to request quick Tunnel: rate limited',
      '2026-12-17T10:00:02Z INF bye'
    ].join('\n')
    expect(lastErrorLine(log)).toBe('failed to request quick Tunnel: rate limited')
    expect(lastErrorLine('INF all good')).toBeNull()
  })
})
