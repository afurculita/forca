import { describe, expect, it } from 'vitest'
import { classifyConsoleError, isLocalDevPageUrl, parseFailedRequest } from './page-errors'

describe('isLocalDevPageUrl', () => {
  it('accepts pages served from this machine', () => {
    expect(isLocalDevPageUrl('http://localhost:3000/')).toBe(true)
    expect(isLocalDevPageUrl('http://127.0.0.1:5173/a')).toBe(true)
    expect(isLocalDevPageUrl('http://[::1]:8080/')).toBe(true)
    expect(isLocalDevPageUrl('http://feat-login.app.localhost:4000/')).toBe(true)
    expect(isLocalDevPageUrl('http://myapp.local/')).toBe(true)
  })
  it('rejects the web and non-web pages', () => {
    expect(isLocalDevPageUrl('https://example.com/')).toBe(false)
    expect(isLocalDevPageUrl('file:///tmp/a.html')).toBe(false)
    expect(isLocalDevPageUrl('not a url')).toBe(false)
  })
})

describe('classifyConsoleError', () => {
  it('tells failed requests from other errors', () => {
    expect(
      classifyConsoleError(
        'Failed to load resource: the server responded with a status of 404 (Not Found)',
        'http://localhost:3000/api/user'
      )
    ).toBe('request')
    expect(
      classifyConsoleError('GET http://localhost:3000/x net::ERR_CONNECTION_REFUSED', '')
    ).toBe('request')
    expect(
      classifyConsoleError('Uncaught TypeError: x is undefined', 'http://localhost:3000/main.js')
    ).toBe('console')
  })
  it('ignores a missing favicon', () => {
    expect(
      classifyConsoleError(
        'Failed to load resource: the server responded with a status of 404 (File not found)',
        'http://127.0.0.1:8000/favicon.ico'
      )
    ).toBeNull()
  })
})

describe('parseFailedRequest', () => {
  it('reads the in-page watcher line', () => {
    expect(
      parseFailedRequest('[forca] failed request 404 http://localhost:5173/api/x?y=1', 'ignored')
    ).toEqual({ status: 404, url: 'http://localhost:5173/api/x?y=1' })
  })

  it("reads Chromium's own error, with the address from its source", () => {
    expect(
      parseFailedRequest(
        'Failed to load resource: the server responded with a status of 500 (Internal Server Error)',
        'http://localhost:3000/api'
      )
    ).toEqual({ status: 500, url: 'http://localhost:3000/api' })
  })

  it('gives no status for a network error', () => {
    expect(parseFailedRequest('net::ERR_CONNECTION_REFUSED', 'http://localhost:3000/x')).toEqual({
      status: null,
      url: 'http://localhost:3000/x'
    })
  })
})
