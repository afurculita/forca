import { describe, expect, it } from 'vitest'
import { porcelainPaths, type FleetPageCheckResult } from './page-check'
import { hasPageCheckProblems, pageCheckProblems, pageCheckPrompt } from './page-check-prompt'

function result(fields: Partial<FleetPageCheckResult> = {}): FleetPageCheckResult {
  return {
    url: 'http://localhost:3000/',
    title: 'Shop',
    consoleErrors: [],
    failedRequests: [],
    build: null,
    after: { path: '/tmp/after.png', thumbnail: null },
    ...fields
  }
}

describe('porcelainPaths', () => {
  it('reads changed, new and renamed paths', () => {
    const output = [' M src/a.ts', '?? notes.md', 'R  new.ts', 'old.ts', 'A  b c.ts', ''].join('\0')
    expect(porcelainPaths(output)).toEqual(['src/a.ts', 'notes.md', 'new.ts', 'b c.ts'])
  })
})

describe('pageCheckPrompt', () => {
  it('asks to check the look when the page loaded fine', () => {
    const check = result()
    expect(hasPageCheckProblems(pageCheckProblems(check))).toBe(false)
    const text = pageCheckPrompt({
      pageId: 'page-1',
      result: check,
      before: { path: '/tmp/before.png', thumbnail: null }
    })
    expect(text).toContain('It loaded without errors')
    expect(text).toContain('Screenshot before your turn: /tmp/before.png')
    expect(text).toContain('Screenshot after the reload: /tmp/after.png')
    expect(text).toContain('--page page-1')
  })

  it('lists the build error, console errors and failed requests', () => {
    const check = result({
      build: { tool: 'vite', state: 'error', error: 'Unexpected token' },
      consoleErrors: [{ at: 0, text: 'boom', source: 'http://localhost:3000/a.js', line: 3 }],
      failedRequests: [{ id: 1, at: 0, status: 404, url: 'http://localhost:3000/x.json' }]
    })
    expect(pageCheckProblems(check)).toEqual({ console: 1, requests: 1, buildFailed: true })
    const text = pageCheckPrompt({ pageId: 'page-1', result: check, before: null })
    expect(text).toContain('shows problems')
    expect(text).toContain('Unexpected token')
    expect(text).toContain('boom (at http://localhost:3000/a.js:3)')
    expect(text).toContain('404 http://localhost:3000/x.json')
    expect(text).not.toContain('before your turn')
  })
})
