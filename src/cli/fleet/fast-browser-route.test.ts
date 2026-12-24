import { describe, expect, it } from 'vitest'
import { batchCommandLines } from './cli-batch'
import { FAST_BROWSER_SPECS, getFastBrowserRoute, parseFastBrowserArgs } from './fast-browser-route'
import { FAST_CLI_FIRST_WORDS } from '../../shared/fleet/fast-cli-commands'
import { specPaths } from '../discovery/command-spec'

describe('fast browser routing', () => {
  it.each([
    ['click', '--selector', '#b'],
    ['dblclick', '--selector', '#b'],
    ['fill', '--selector', '#q', '--value', 'hello world'],
    ['type', '--input', 'hello world'],
    ['keypress', '--key', 'Enter'],
    ['hover', '--selector', '#b'],
    ['scroll', '--direction', 'down', '--amount', '100'],
    ['eval', '--expression', 'document.title'],
    ['snapshot', '--compact'],
    ['screenshot', '--format', 'png'],
    ['wait', '--selector', '#q'],
    ['tab', 'list'],
    ['tab', 'create', '--url', 'http://127.0.0.1:8765/'],
    ['goto', '--url', 'http://127.0.0.1:8765/']
  ])('routes %s through browser handlers', (...argv) => {
    expect(getFastBrowserRoute(argv, {})).toBe('browser')
  })

  it('keeps global flags, assignments, and page values intact', () => {
    const argv = [
      '--json',
      'fill',
      '--selector=#q',
      '--value=--help',
      '--page',
      'copied page reference',
      '--json=false'
    ]
    const before = [...argv]
    expect(getFastBrowserRoute(argv, {})).toBe('browser')
    expect(parseFastBrowserArgs(argv)).toEqual({
      commandPath: ['browser', 'fill'],
      flags: new Map([
        ['selector', '#q'],
        ['value', '--help'],
        ['page', 'copied page reference']
      ]),
      positionalFlagConflicts: []
    })
    expect(argv).toEqual(before)
  })

  it.each([
    [],
    ['--help'],
    ['help', 'click'],
    ['click', '--help'],
    ['click', '-h'],
    ['click', '--unknown'],
    ['snapshot', '--compact=false'],
    ['tab'],
    ['click', '--host', 'runtime:x', '--selector', '#b'],
    ['click', '--selector', '#b', '--', 'x'],
    ['tab', 'list', '--page', 'p1'],
    ['click', '#b'],
    ['status', '--json'],
    ['click', '--environment', 'local'],
    ['click', '--pairing-code=remote'],
    ['--environment=server', 'snapshot']
  ])('falls back for unsupported argv %j', (...argv) => {
    expect(getFastBrowserRoute(argv, {})).toBe('full')
  })

  it.each(['ORCA_ENVIRONMENT', 'ORCA_PAIRING_CODE', 'ORCA_REMOTE_PAIRING'])(
    'leaves %s routing to the full CLI',
    (key) => {
      expect(getFastBrowserRoute(['click', '--page', 'p1'], { [key]: 'server' })).toBe('full')
      expect(getFastBrowserRoute(['batch'], { [key]: 'server' })).toBe('full')
      expect(getFastBrowserRoute(['snapshot'], { [key]: '' })).toBe('browser')
    }
  )

  it('routes each mixed batch line after applying the existing batch defaults', () => {
    expect(getFastBrowserRoute(['batch', '--page', 'p1', '--json'], {})).toBe('batch')
    const commands = batchCommandLines(
      'click --selector "#b"\nstatus\neval --expression "document.title"',
      { page: 'p1', json: true }
    )
    expect(commands.map((argv) => getFastBrowserRoute(argv, {}))).toEqual([
      'browser',
      'full',
      'browser'
    ])
    expect(commands[1]).toEqual(['status', '--page', 'p1', '--json'])
  })

  it('sends every fast command to orca-fast from the launcher', () => {
    const firstWords = new Set(FAST_BROWSER_SPECS.flatMap(specPaths).map((path) => path[0]))
    expect([...firstWords, 'batch'].sort()).toEqual([...FAST_CLI_FIRST_WORDS].sort())
  })
})
