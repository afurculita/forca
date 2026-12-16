import { describe, expect, it } from 'vitest'
import { findPortClash, mayHoldPortClash } from './port-clash-parse'

describe('findPortClash', () => {
  it('reads the port from common server errors', () => {
    expect(findPortClash('Error: listen EADDRINUSE: address already in use :::3000\n')).toBe(3000)
    expect(findPortClash('Error: listen EADDRINUSE: address already in use 127.0.0.1:8080')).toBe(
      8080
    )
    expect(findPortClash('error: Port 5173 is already in use\n')).toBe(5173)
    expect(
      findPortClash(
        'Address already in use - bind(2) for "127.0.0.1" port 3000 (Errno::EADDRINUSE)'
      )
    ).toBe(3000)
    expect(findPortClash('listen tcp :8080: bind: address already in use')).toBe(8080)
    expect(
      findPortClash(
        "ERROR: [Errno 48] error while attempting to bind on address ('127.0.0.1', 8000): address already in use"
      )
    ).toBe(8000)
  })

  it('finds the port in the error object below the message', () => {
    const text = [
      'node:events:497 Error: listen EADDRINUSE: address already in use',
      '    at Server.setupListenHandle',
      "  code: 'EADDRINUSE',",
      "  syscall: 'listen',",
      '  port: 4321'
    ].join('\n')
    expect(findPortClash(text)).toBe(4321)
  })

  it('ignores colours and a clock in front of the message', () => {
    expect(
      findPortClash(
        '\x1b[31m[12:34:56] Error: listen EADDRINUSE: address already in use :::3000\x1b[0m'
      )
    ).toBe(3000)
  })

  it('does not count servers that move to the next port by themselves', () => {
    expect(findPortClash('Port 5173 is in use, trying another one...')).toBeNull()
    expect(findPortClash(' ⚠ Port 3000 is in use, trying 3001 instead.')).toBeNull()
  })

  it('is null when the message names no port', () => {
    expect(findPortClash('OSError: [Errno 48] Address already in use')).toBeNull()
    expect(findPortClash('12:34:56 Error: That port is already in use.')).toBeNull()
  })

  it('only looks closer at chunks that may hold a clash', () => {
    expect(mayHoldPortClash('compiled in 120ms')).toBe(false)
    expect(mayHoldPortClash('code: EADDRINUSE')).toBe(true)
  })
})
