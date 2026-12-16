import { describe, expect, it } from 'vitest'
import {
  findOwningShell,
  isForegroundJob,
  parseLsofCwd,
  parseElapsedSeconds,
  parseProcessRows
} from './dev-server-process'

describe('parseElapsedSeconds', () => {
  it('reads every ps elapsed shape', () => {
    expect(parseElapsedSeconds('00:05')).toBe(5)
    expect(parseElapsedSeconds('12:34')).toBe(754)
    expect(parseElapsedSeconds('01:00:00')).toBe(3600)
    expect(parseElapsedSeconds('2-03:04:05')).toBe(2 * 86_400 + 3 * 3600 + 4 * 60 + 5)
  })
  it('returns null for anything else', () => {
    expect(parseElapsedSeconds('-')).toBeNull()
    expect(parseElapsedSeconds('')).toBeNull()
  })
})

const TABLE = [
  '    1     0     1     0 10-00:00:00 /sbin/launchd',
  '  500     1   500   900    05:00 /bin/zsh -l',
  '  900   500   900   900    04:00 node /opt/homebrew/bin/pnpm dev',
  '  901   900   900   900    03:59 node /repo/node_modules/.bin/../vite/bin/vite.js',
  '  950     1   950    -1    01:00 node server.js'
].join('\n')

describe('parseProcessRows', () => {
  it('keeps commands with spaces whole', () => {
    const rows = parseProcessRows(TABLE)
    expect(rows).toHaveLength(5)
    expect(rows[3]).toMatchObject({
      pid: 901,
      ppid: 900,
      pgid: 900,
      tpgid: 900,
      elapsedSeconds: 239,
      command: 'node /repo/node_modules/.bin/../vite/bin/vite.js'
    })
  })
})

describe('findOwningShell', () => {
  const rows = parseProcessRows(TABLE)
  it('walks up to the terminal shell and keeps the command typed there', () => {
    expect(findOwningShell(rows, 901, new Map([[500, 'pty-a']]))).toEqual({
      ptyId: 'pty-a',
      launchPid: 900
    })
  })
  it('is the server itself when the shell started it directly', () => {
    expect(findOwningShell(rows, 900, new Map([[500, 'pty-a']]))).toEqual({
      ptyId: 'pty-a',
      launchPid: 900
    })
  })
  it('returns null for a process no terminal started', () => {
    expect(findOwningShell(rows, 950, new Map([[500, 'pty-a']]))).toBeNull()
  })
})

describe('parseLsofCwd', () => {
  it('reads the path line', () => {
    expect(parseLsofCwd('p901\nfcwd\nn/Users/me/repo/apps/web\n')).toBe('/Users/me/repo/apps/web')
    expect(parseLsofCwd('')).toBeNull()
  })
})

describe('isForegroundJob', () => {
  const rows = parseProcessRows(TABLE)
  it('is true for the job in front of its terminal', () => {
    expect(isForegroundJob(rows.find((row) => row.pid === 901)!)).toBe(true)
  })
  it('is false for a process with no terminal', () => {
    expect(isForegroundJob(rows.find((row) => row.pid === 950)!)).toBe(false)
  })
})
