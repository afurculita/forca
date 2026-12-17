import { describe, expect, it } from 'vitest'
import { browseLockBlocksEarly, enforceBrowseLock } from './browse-lock'

const locked = { ORCA_BROWSE_LOCK_PAGE: 'p1' }

describe('browse lock', () => {
  it('points page commands at the locked page', () => {
    const flags = new Map<string, string | boolean>([['element', 'e3']])
    enforceBrowseLock(['click'], flags, locked)
    expect(flags.get('page')).toBe('p1')
  })

  it('keeps a --page that names the locked page', () => {
    const flags = new Map<string, string | boolean>([['page', 'p1']])
    expect(() => enforceBrowseLock(['snapshot'], flags, locked)).not.toThrow()
  })

  it.each([['terminal', 'send'], ['tab', 'list'], ['open-url'], ['upload'], ['exec'], ['browse']])(
    'refuses %s',
    (...path) => {
      expect(() => enforceBrowseLock(path, new Map(), locked)).toThrow(/only commands on this page/)
    }
  )

  it('refuses another page', () => {
    const flags = new Map<string, string | boolean>([['page', 'p2']])
    expect(() => enforceBrowseLock(['eval'], flags, locked)).toThrow(/only on page p1/)
  })

  it('opens only http and https pages', () => {
    const local = new Map<string, string | boolean>([['url', 'file:///etc/hosts']])
    expect(() => enforceBrowseLock(['goto'], local, locked)).toThrow(/http and https/)
    const web = new Map<string, string | boolean>([['url', 'https://example.com']])
    expect(() => enforceBrowseLock(['goto'], web, locked)).not.toThrow()
  })

  it('does nothing without the lock', () => {
    const flags = new Map<string, string | boolean>()
    enforceBrowseLock(['terminal', 'send'], flags, {})
    expect(flags.has('page')).toBe(false)
  })

  it('blocks the commands cli-main runs before parsing', () => {
    expect(browseLockBlocksEarly(['claude-teams'], locked)).toBe(true)
    expect(browseLockBlocksEarly(['click'], locked)).toBe(false)
    expect(browseLockBlocksEarly(['claude-teams'], {})).toBe(false)
  })
})
