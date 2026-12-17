import { describe, expect, it } from 'vitest'
import {
  fakeFetchPattern,
  fakeLabel,
  fakePattern,
  fakeResponseHeaders,
  findFake,
  parseFakes,
  patternMatches,
  type FakeResponse
} from './tab-fakes'

const fake = (change: Partial<FakeResponse>): FakeResponse => ({
  id: 'a',
  method: 'ANY',
  pattern: '/api/cart',
  status: 500,
  headers: [],
  body: '',
  ...change
})

describe('fakePattern', () => {
  it('takes paths and http(s) addresses, with * anywhere', () => {
    expect(fakePattern(' /api/cart ')).toBe('/api/cart')
    expect(fakePattern('http://localhost:3000/api/*')).toBe('http://localhost:3000/api/*')
    expect(fakePattern('https://*.example.com/v1')).toBe('https://*.example.com/v1')
    expect(fakePattern('')).toBeNull()
    expect(fakePattern('api/cart')).toBeNull()
    expect(fakePattern('ftp://host/x')).toBeNull()
    expect(fakePattern('/a b')).toBeNull()
    expect(fakePattern('/a#b')).toBeNull()
  })
})

describe('patternMatches', () => {
  it('ignores the query unless the pattern has one', () => {
    expect(patternMatches('/api/cart', 'http://localhost:3000/api/cart?id=3')).toBe(true)
    expect(patternMatches('/api/cart', 'http://localhost:3000/api/cart/3')).toBe(false)
    expect(patternMatches('/api/cart?id=3', 'http://x.test/api/cart?id=3')).toBe(true)
    expect(patternMatches('/api/cart?id=3', 'http://x.test/api/cart?id=4')).toBe(false)
  })

  it('matches a full address on its origin, and * as any text', () => {
    expect(patternMatches('http://localhost:3000/api/*', 'http://localhost:3000/api/a/b')).toBe(
      true
    )
    expect(patternMatches('http://localhost:3000/api/*', 'http://localhost:4000/api/a')).toBe(false)
    expect(patternMatches('https://*.example.com/v1', 'https://api.example.com/v1')).toBe(true)
    // Regular-expression characters in the pattern are plain text.
    expect(patternMatches('/a.b(1)', 'http://x.test/a.b(1)')).toBe(true)
    expect(patternMatches('/a.b', 'http://x.test/aXb')).toBe(false)
  })
})

describe('findFake', () => {
  it('picks the first fake for the method; ANY skips CORS preflights', () => {
    const fakes = [fake({ id: 'post', method: 'POST' }), fake({ id: 'any' })]
    expect(findFake(fakes, 'post', 'http://x.test/api/cart')?.id).toBe('post')
    expect(findFake(fakes, 'GET', 'http://x.test/api/cart')?.id).toBe('any')
    expect(findFake(fakes, 'OPTIONS', 'http://x.test/api/cart')).toBeNull()
    expect(findFake(fakes, 'GET', 'http://x.test/api/other')).toBeNull()
  })
})

describe('fakeFetchPattern', () => {
  it('escapes ? and \\ but keeps * a wildcard', () => {
    expect(fakeFetchPattern('/api/cart?id=3')).toBe('*/api/cart\\?id=3*')
    expect(fakeFetchPattern('http://x.test/api/*')).toBe('http://x.test/api/**')
  })
})

describe('fakeResponseHeaders', () => {
  it('adds a content type and CORS permission only when missing', () => {
    expect(fakeResponseHeaders(fake({ body: '{"a":1}' }), null)).toEqual([
      { name: 'Content-Type', value: 'application/json; charset=utf-8' }
    ])
    const own = fake({
      body: 'hi',
      headers: [{ name: 'access-control-allow-origin', value: '*' }]
    })
    expect(fakeResponseHeaders(own, 'http://a.test').map((h) => h.name)).toEqual([
      'access-control-allow-origin',
      'Content-Type'
    ])
    expect(fakeResponseHeaders(fake({}), 'http://a.test').map((h) => h.value)).toContain(
      'http://a.test'
    )
  })
})

describe('parseFakes', () => {
  it('normalizes the method and refuses bad fakes', () => {
    expect(parseFakes([{ ...fake({}), method: 'get' }])?.[0].method).toBe('GET')
    expect(parseFakes([{ ...fake({}), status: 99 }])).toBeNull()
    expect(parseFakes([{ ...fake({}), pattern: 'nope' }])).toBeNull()
    expect(parseFakes([{ ...fake({}), headers: [{ name: 'Bad Name', value: 'x' }] }])).toBeNull()
    expect(parseFakes('x')).toBeNull()
  })
})

describe('fakeLabel', () => {
  it('shows the path of a full address', () => {
    expect(fakeLabel(fake({ method: 'GET', pattern: 'http://x.test/api/cart' }))).toBe(
      'GET /api/cart → 500'
    )
    expect(fakeLabel(fake({ pattern: 'http://x.test' }))).toBe('/ → 500')
  })
})
