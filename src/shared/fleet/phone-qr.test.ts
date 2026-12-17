import { describe, expect, it } from 'vitest'
import { bestReach, bindReach, listenOnNetworkCommand, phoneUrl, pickLanAddress } from './phone-qr'

describe('phone QR (LOCAL-281)', () => {
  it('reads where a listener accepts connections from', () => {
    expect(bindReach('*')).toEqual({ kind: 'all' })
    expect(bindReach('0.0.0.0')).toEqual({ kind: 'all' })
    expect(bindReach('[::]')).toEqual({ kind: 'all' })
    expect(bindReach('127.0.0.1')).toEqual({ kind: 'loopback' })
    expect(bindReach('[::1]')).toEqual({ kind: 'loopback' })
    expect(bindReach('localhost')).toEqual({ kind: 'loopback' })
    expect(bindReach('192.168.1.20')).toEqual({ kind: 'one', host: '192.168.1.20' })
  })

  it('takes the widest listener on a port', () => {
    expect(bestReach(['127.0.0.1', '::1'])).toEqual({ kind: 'loopback' })
    expect(bestReach(['::1', '*'])).toEqual({ kind: 'all' })
    expect(bestReach(['127.0.0.1', '10.0.0.4'])).toEqual({ kind: 'one', host: '10.0.0.4' })
    expect(bestReach([])).toEqual({ kind: 'loopback' })
  })

  it('picks the Wi-Fi IPv4 address and skips tunnels, bridges and link-local', () => {
    const entry = (name: string, address: string, family = 'IPv4', internal = false) => ({
      name,
      address,
      family,
      internal
    })
    expect(
      pickLanAddress([
        entry('lo0', '127.0.0.1', 'IPv4', true),
        entry('utun3', '100.64.0.2'),
        entry('bridge100', '192.168.64.1'),
        entry('en5', '169.254.10.1'),
        entry('en1', '10.0.0.9'),
        entry('en0', 'fe80::1', 'IPv6'),
        entry('en0', '192.168.1.20')
      ])
    ).toBe('192.168.1.20')
    expect(pickLanAddress([entry('en1', '10.0.0.9')])).toBe('10.0.0.9')
    expect(pickLanAddress([entry('utun0', '100.64.0.2')])).toBeNull()
  })

  it('keeps the page path and query on the network address', () => {
    expect(
      phoneUrl('http://myapp.forca.localhost:4000/a/b?c=1#d', '192.168.1.20', 5173, 'http')
    ).toBe('http://192.168.1.20:5173/a/b?c=1#d')
    expect(phoneUrl('not a url', '192.168.1.20', 5173, 'http')).toBeNull()
  })

  it('names the fix per tool', () => {
    expect(listenOnNetworkCommand('vite', 5173)).toBe('vite --host')
    expect(listenOnNetworkCommand('next', 3000)).toBe('next dev -H 0.0.0.0')
    expect(listenOnNetworkCommand('python http', 8000)).toBe(
      'python3 -m http.server 8000 --bind 0.0.0.0'
    )
    expect(listenOnNetworkCommand('constructor', 1)).toBeNull()
    expect(listenOnNetworkCommand('node', 1)).toBeNull()
  })
})
