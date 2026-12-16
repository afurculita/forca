import { describe, expect, it } from 'vitest'
import { clockTime, consoleErrorLines, fixWithAgentPrompt } from './fix-with-agent-prompt'

const AT = new Date(2026, 11, 16, 14, 3, 9).getTime()

describe('consoleErrorLines', () => {
  it('folds the same error logged again right after', () => {
    const boom = { at: AT, text: 'boom', source: 'http://localhost:3000/app.js', line: 12 }
    const lines = consoleErrorLines([boom, boom, boom, { ...boom, text: 'other', line: 0 }])
    expect(lines).toEqual([
      '[14:03:09] boom (at http://localhost:3000/app.js:12) (×3)',
      '[14:03:09] other (at http://localhost:3000/app.js)'
    ])
  })

  it('cuts very long messages short', () => {
    const [line] = consoleErrorLines([{ at: AT, text: 'x'.repeat(5_000), source: '', line: 0 }])
    expect(line?.length).toBeLessThan(700)
    expect(line?.endsWith('…')).toBe(true)
  })
})

describe('fixWithAgentPrompt', () => {
  it('holds the page, errors, failed requests, screenshot and server lines', () => {
    const prompt = fixWithAgentPrompt({
      pageId: 'page-1',
      url: 'http://localhost:3000/cart',
      title: 'Cart',
      consoleErrors: [{ at: AT, text: 'TypeError: x is undefined', source: '', line: 0 }],
      failedRequests: [
        { id: 1, at: AT, status: 500, url: 'http://localhost:3000/api/cart' },
        { id: 2, at: AT, status: null, url: 'http://localhost:3000/api/user' }
      ],
      screenshotPath: '/tmp/shot.png',
      server: { label: 'vite on port 3000', lines: ['ready', 'Error: db down'] }
    })
    expect(prompt).toContain('Page: Cart (http://localhost:3000/cart)')
    expect(prompt).toContain('/tmp/shot.png')
    expect(prompt).toContain(`[${clockTime(AT)}] TypeError: x is undefined`)
    expect(prompt).toContain('500 http://localhost:3000/api/cart')
    expect(prompt).toContain('network error http://localhost:3000/api/user')
    expect(prompt).toContain("server's terminal (vite on port 3000)")
    expect(prompt).toContain('Error: db down')
    expect(prompt).toContain('--page page-1')
  })

  it('leaves out what it does not have', () => {
    const prompt = fixWithAgentPrompt({
      pageId: 'p',
      url: 'http://localhost:3000/',
      title: '',
      consoleErrors: [],
      failedRequests: [],
      screenshotPath: null,
      server: null
    })
    expect(prompt).toContain('Page: http://localhost:3000/')
    expect(prompt).not.toContain('screenshot')
    expect(prompt).not.toContain('Console errors')
    expect(prompt).not.toContain('Failed requests')
    expect(prompt).not.toContain("server's terminal")
  })

  it('holds the build error the live-reload socket reported', () => {
    const prompt = fixWithAgentPrompt({
      pageId: 'p',
      url: 'http://localhost:5173/',
      title: '',
      consoleErrors: [],
      failedRequests: [],
      screenshotPath: null,
      server: null,
      buildError: 'src/App.tsx: Unexpected token (5:2)\n  4 | <div>'
    })
    expect(prompt).toContain(
      "The dev server's build failed:\n<<<\nsrc/App.tsx: Unexpected token (5:2)"
    )
  })

  it('explains blocked requests in plain words', () => {
    const prompt = fixWithAgentPrompt({
      pageId: 'p',
      url: 'http://localhost:3000/',
      title: '',
      consoleErrors: [
        {
          at: AT,
          text: "Access to fetch at 'http://localhost:8080/api' from origin 'http://localhost:3000' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.",
          source: 'http://localhost:3000/',
          line: 0
        }
      ],
      failedRequests: [],
      screenshotPath: null,
      server: null
    })
    expect(prompt).toContain(
      "- The API at :8080 does not allow this page's origin. Likely fix: Add http://localhost:3000 to its CORS allow list"
    )
  })

  it('keeps only the last server lines', () => {
    const lines = Array.from({ length: 100 }, (_, index) => `line ${index}`)
    const prompt = fixWithAgentPrompt({
      pageId: 'p',
      url: 'http://localhost:3000/',
      title: '',
      consoleErrors: [],
      failedRequests: [],
      screenshotPath: null,
      server: { label: 'node on port 3000', lines }
    })
    expect(prompt).toContain('line 99')
    expect(prompt).not.toContain('line 59\n')
    expect(prompt).toContain('line 60')
  })
})
