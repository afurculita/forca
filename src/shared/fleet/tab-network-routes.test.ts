import { describe, expect, it } from 'vitest'
import {
  parseApiRoutes,
  rewriteUrl,
  routeFetchPattern,
  routePrefix,
  routeTargetLabel
} from './tab-network-routes'

describe('tab API switches', () => {
  it('reads an address prefix, adding http:// when it has no scheme', () => {
    expect(routePrefix('https://api.example.com/')).toBe('https://api.example.com')
    expect(routePrefix('localhost:8080/api/')).toBe('http://localhost:8080/api')
    expect(routePrefix('https://api.example.com/?a=1')).toBeNull()
    expect(routePrefix('ftp://files.example.com')).toBeNull()
    expect(routePrefix('https://user:secret@api.example.com')).toBeNull()
  })

  it('refuses a switch to the same address', () => {
    expect(parseApiRoutes([{ from: 'localhost:8080', to: 'http://localhost:8080/' }])).toBeNull()
    expect(parseApiRoutes([{ from: 'https://api.example.com', to: 'localhost:8080' }])).toEqual([
      { from: 'https://api.example.com', to: 'http://localhost:8080' }
    ])
  })

  it('keeps path and query, matches whole host names, and prefers the longest prefix', () => {
    const routes = [
      { from: 'https://api.example.com', to: 'http://localhost:8080' },
      { from: 'https://api.example.com/v2', to: 'https://staging.example.com/v2' }
    ]
    expect(rewriteUrl('https://api.example.com/v1/cart?id=3', routes)).toBe(
      'http://localhost:8080/v1/cart?id=3'
    )
    expect(rewriteUrl('https://api.example.com/v2/cart', routes)).toBe(
      'https://staging.example.com/v2/cart'
    )
    expect(rewriteUrl('https://api.example.com.evil.test/x', routes)).toBeNull()
    expect(rewriteUrl('https://other.example.com/x', routes)).toBeNull()
  })

  it('escapes wildcards for CDP and names the target briefly', () => {
    expect(routeFetchPattern('http://localhost:8080/a*b')).toBe('http://localhost:8080/a\\*b*')
    expect(routeTargetLabel('http://localhost:8080')).toBe('localhost:8080')
    expect(routeTargetLabel('http://localhost:8080/api')).toBe('localhost:8080/api')
  })
})
