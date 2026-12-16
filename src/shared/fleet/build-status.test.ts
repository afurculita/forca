import { describe, expect, it } from 'vitest'
import {
  BUILD_REPORT_MARK,
  buildWatchHint,
  cleanBuildError,
  firstBuildErrorLine,
  nextBuildStatus,
  parseBuildReport,
  type FleetBuildReport,
  type FleetBuildStatus
} from './build-status'

function run(reports: FleetBuildReport[]): FleetBuildStatus | null {
  return reports.reduce<FleetBuildStatus | null>(nextBuildStatus, null)
}

describe('parseBuildReport', () => {
  it('reads the line the page script logs', () => {
    const line = `${BUILD_REPORT_MARK} ${JSON.stringify({ tool: 'vite', event: 'error', error: 'x' })}`
    expect(parseBuildReport(line)).toEqual({ tool: 'vite', event: 'error', error: 'x' })
  })

  it('refuses other lines and unknown tools', () => {
    expect(parseBuildReport('[forca] failed request 404 http://x')).toBeNull()
    expect(parseBuildReport(`${BUILD_REPORT_MARK} not json`)).toBeNull()
    expect(parseBuildReport(`${BUILD_REPORT_MARK} {"tool":"parcel","event":"ok"}`)).toBeNull()
  })
})

describe('nextBuildStatus', () => {
  it('vite: connected is built, an error fails, the next update clears it', () => {
    const failed = run([
      { tool: 'vite', event: 'connected', error: null },
      { tool: 'vite', event: 'error', error: '/src/App.tsx: Unexpected token (5:2)' }
    ])
    expect(failed).toEqual({
      tool: 'vite',
      state: 'error',
      error: '/src/App.tsx: Unexpected token (5:2)'
    })
    expect(nextBuildStatus(failed, { tool: 'vite', event: 'update', error: null })?.state).toBe(
      'ok'
    )
  })

  it('vite: an error overlay already on the page counts as failed', () => {
    expect(run([{ tool: 'vite', event: 'overlay', error: 'boom' }])?.state).toBe('error')
  })

  it('webpack: invalid is building, errors fail, ok and warnings are built', () => {
    expect(run([{ tool: 'webpack', event: 'invalid', error: null }])?.state).toBe('building')
    expect(run([{ tool: 'webpack', event: 'errors', error: 'Module not found' }])?.state).toBe(
      'error'
    )
    expect(run([{ tool: 'webpack', event: 'warnings', error: null }])?.state).toBe('ok')
  })

  it('next: building, then built with or without errors', () => {
    expect(run([{ tool: 'next', event: 'building', error: null }])?.state).toBe('building')
    expect(run([{ tool: 'next', event: 'built', error: null }])?.state).toBe('ok')
    expect(run([{ tool: 'next', event: 'sync', error: './app/page.tsx\nError: x' }])).toEqual({
      tool: 'next',
      state: 'error',
      error: './app/page.tsx\nError: x'
    })
  })

  it('keeps the same object for messages that are not about builds', () => {
    const ok = run([{ tool: 'vite', event: 'connected', error: null }])
    expect(nextBuildStatus(ok, { tool: 'vite', event: 'ping', error: null })).toBe(ok)
    expect(nextBuildStatus(ok, { tool: 'vite', event: 'update', error: null })).toBe(ok)
  })

  it('forgets the status when the socket closes', () => {
    const ok = run([{ tool: 'vite', event: 'connected', error: null }])
    expect(nextBuildStatus(ok, { tool: 'vite', event: 'closed', error: null })).toBeNull()
  })
})

describe('cleanBuildError', () => {
  it('drops terminal colors and blank lines', () => {
    const esc = String.fromCharCode(27)
    expect(cleanBuildError(`${esc}[31mFailed${esc}[39m\n\n  at x  \n`)).toBe('Failed\n  at x')
    expect(firstBuildErrorLine('Failed\n  at x')).toBe('Failed')
    expect(firstBuildErrorLine(null)).toBe('')
    expect(firstBuildErrorLine('Transform failed with 1 error:\n/main.ts:2:17: ERROR: x')).toBe(
      '/main.ts:2:17: ERROR: x'
    )
  })
})

describe('buildWatchHint', () => {
  it('names webpack-dev-server servers only', () => {
    expect(buildWatchHint('webpack', null)).toBe('webpack')
    expect(buildWatchHint('node', 'node node_modules/.bin/react-scripts start')).toBe('webpack')
    expect(buildWatchHint('vite', 'node node_modules/.bin/vite')).toBeNull()
  })
})
