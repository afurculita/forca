import { describe, expect, it } from 'vitest'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import {
  DEFAULT_PINS,
  devToolFacts,
  devToolWorks,
  parsePins,
  shownPins,
  togglePin
} from './dev-tools-model'

const ALL = { web: true, server: true, restart: true, workspace: true }

describe('dev tool pins', () => {
  it('starts with Restart, Server log, Screen sizes and On phone', () => {
    expect(parsePins(null)).toEqual(['restart', 'log', 'sizes', 'phone'])
    expect(parsePins({})).toEqual([...DEFAULT_PINS])
  })

  it('keeps known tools once each, at most four, and an empty list', () => {
    expect(parsePins({ pins: ['log', 'nope', 'log', 'api', 'copy', 'reset', 'headers'] })).toEqual([
      'log',
      'api',
      'copy',
      'reset'
    ])
    expect(parsePins({ pins: [] })).toEqual([])
  })

  it('pins at the end, unpins in place, and refuses a fifth', () => {
    expect(togglePin(['log'], 'api')).toEqual({ pins: ['log', 'api'], outcome: 'pinned' })
    expect(togglePin(['log', 'api', 'copy'], 'api')).toEqual({
      pins: ['log', 'copy'],
      outcome: 'unpinned'
    })
    expect(togglePin(DEFAULT_PINS, 'api')).toEqual({ pins: [...DEFAULT_PINS], outcome: 'full' })
  })

  it('shows only the pins that work on the page', () => {
    expect(shownPins(DEFAULT_PINS, ALL)).toEqual([...DEFAULT_PINS])
    // A server not started in a Forca terminal cannot be restarted.
    expect(shownPins(DEFAULT_PINS, { ...ALL, restart: false })).toEqual(['log', 'sizes', 'phone'])
    // A page no local server serves keeps only the tools that work on any page.
    expect(
      shownPins(['restart', 'log', 'sizes', 'headers'], {
        web: true,
        server: false,
        restart: false,
        workspace: false
      })
    ).toEqual(['sizes', 'headers'])
  })
})

describe('dev tool facts', () => {
  const port: WorkspacePort = {
    kind: 'external',
    id: 'p1',
    port: 3010,
    protocol: 'http',
    bindHost: '127.0.0.1',
    connectHost: '127.0.0.1',
    pid: 42,
    processName: 'node'
  }

  it('can restart only a server with a pid in a Forca terminal', () => {
    const page = { url: 'http://localhost:3010/', port, restartPtyId: 'pty-1' }
    expect(devToolFacts(page)).toEqual({ web: true, server: true, restart: true, workspace: false })
    expect(devToolFacts({ ...page, restartPtyId: null }).restart).toBe(false)
    expect(devToolFacts({ ...page, port: { ...port, pid: undefined } }).restart).toBe(false)
  })

  it('offers no tool on a page without a web address', () => {
    const facts = devToolFacts({ url: 'file:///tmp/a.html', port: null, restartPtyId: null })
    expect(devToolWorks('headers', facts)).toBe(false)
    expect(devToolWorks('stable', facts)).toBe(false)
  })
})
