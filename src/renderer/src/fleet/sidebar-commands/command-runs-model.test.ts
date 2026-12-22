import { describe, expect, it } from 'vitest'
import {
  commandRunElapsed,
  commandRunHasCard,
  commandRunState,
  devAppKeysToStart,
  findLocalUrl,
  fixRequestPrompt,
  lastOutputLine,
  localUrlLabel,
  runListSummary,
  type CommandRun
} from './command-runs-model'

function run(change: Partial<CommandRun> = {}): CommandRun {
  return {
    tabId: 't1',
    worktreeId: 'w1',
    commandKey: 'k1',
    label: 'Test',
    command: 'pnpm test',
    startedAt: 1_000,
    endedAt: null,
    exitCode: null,
    stopped: false,
    lastLine: '',
    localUrl: null,
    dismissed: false,
    ...change
  }
}

describe('commandRunState', () => {
  it('is running until the shell reports the end', () => {
    expect(commandRunState(run())).toBe('running')
  })
  it('passes on exit 0 and on an unknown exit code', () => {
    expect(commandRunState(run({ endedAt: 2_000, exitCode: 0 }))).toBe('passed')
    expect(commandRunState(run({ endedAt: 2_000, exitCode: null }))).toBe('passed')
  })
  it('fails on any other exit code', () => {
    expect(commandRunState(run({ endedAt: 2_000, exitCode: 1 }))).toBe('failed')
  })
  it('counts Ctrl+C and a pressed Stop as stopped', () => {
    expect(commandRunState(run({ endedAt: 2_000, exitCode: 130 }))).toBe('stopped')
    expect(commandRunState(run({ endedAt: 2_000, exitCode: 1, stopped: true }))).toBe('stopped')
  })
})

describe('commandRunHasCard', () => {
  it('shows running and failed runs only', () => {
    expect(commandRunHasCard(run())).toBe(true)
    expect(commandRunHasCard(run({ endedAt: 2_000, exitCode: 2 }))).toBe(true)
    expect(commandRunHasCard(run({ endedAt: 2_000, exitCode: 0 }))).toBe(false)
    expect(commandRunHasCard(run({ endedAt: 2_000, exitCode: 130 }))).toBe(false)
  })
  it('hides a dismissed card', () => {
    expect(commandRunHasCard(run({ dismissed: true }))).toBe(false)
  })
})

describe('commandRunElapsed', () => {
  it('counts to now while running and to the end after', () => {
    expect(commandRunElapsed(run(), 13_000)).toBe('12s')
    expect(commandRunElapsed(run({ endedAt: 253_000 }), 999_999)).toBe('4m 12s')
    expect(commandRunElapsed(run(), 1_000 + 3_660_000)).toBe('1h 1m')
  })
})

describe('lastOutputLine', () => {
  it('skips the prompt, the echoed command and blank lines', () => {
    const text = '~/forca % pnpm test\n\n Tests  3 failed | 40 passed\n\n~/forca %\n'
    expect(lastOutputLine(text, 'pnpm test')).toBe('Tests  3 failed | 40 passed')
  })
  it('skips box frames and colour codes', () => {
    const text = '\x1b[32m  ➜  Local:   http://localhost:5173/\x1b[0m\n  ╰────────╯\n'
    expect(lastOutputLine(text, 'pnpm dev')).toBe('➜  Local:   http://localhost:5173/')
  })
  it('skips a prompt with spaces in it', () => {
    const text = 'user@mac repo % echo built; false\nbuilt\nuser@mac repo %\n'
    expect(lastOutputLine(text, 'echo built; false')).toBe('built')
  })
  it('is empty when nothing was printed', () => {
    expect(lastOutputLine('~/forca % pnpm dev\n', 'pnpm dev')).toBe('')
  })
})

describe('findLocalUrl', () => {
  it('finds a dev server address', () => {
    expect(findLocalUrl('  ➜  Local:   http://localhost:5173/\n')).toBe('http://localhost:5173/')
  })
  it('turns 0.0.0.0 and [::] into localhost and drops trailing punctuation', () => {
    expect(findLocalUrl('listening on http://0.0.0.0:3000.')).toBe('http://localhost:3000')
    expect(findLocalUrl('at http://[::]:8080/app')).toBe('http://localhost:8080/app')
  })
  it('ignores addresses that are not local', () => {
    expect(findLocalUrl('see https://example.com:443/docs')).toBeNull()
  })
})

describe('localUrlLabel', () => {
  it('shows the port', () => {
    expect(localUrlLabel('http://localhost:5173/')).toBe(':5173')
    expect(localUrlLabel('http://localhost/')).toBe('localhost')
  })
})

describe('fixRequestPrompt', () => {
  it('names the command, its exit code and the end of its output', () => {
    const prompt = fixRequestPrompt(run({ endedAt: 2_000, exitCode: 1 }), 'a\nb\nFAIL x.spec.ts\n')
    expect(prompt).toContain('"Test" (`pnpm test`)')
    expect(prompt).toContain('exit code 1')
    expect(prompt).toContain('FAIL x.spec.ts')
  })
  it('keeps only the last 80 lines', () => {
    const output = Array.from({ length: 120 }, (_, i) => `line ${i}`).join('\n')
    const prompt = fixRequestPrompt(run({ endedAt: 2_000, exitCode: 1 }), output)
    expect(prompt).not.toContain('line 39\n')
    expect(prompt).toContain('line 40\n')
    expect(prompt).toContain('line 119')
  })
})

describe('devAppKeysToStart', () => {
  it('skips dev apps that already run and keeps the marked order', () => {
    const runs = [
      run({ tabId: 'a', commandKey: 'api' }),
      run({ tabId: 'b', commandKey: 'web', endedAt: 2_000, exitCode: 1 })
    ]
    expect(devAppKeysToStart(['web', 'api', 'worker'], runs)).toEqual(['web', 'worker'])
  })
})

describe('runListSummary', () => {
  it('counts running and failed runs and lists the running ports', () => {
    const runs = [
      run({ tabId: 'a', localUrl: 'http://localhost:3008' }),
      run({ tabId: 'b' }),
      run({ tabId: 'c', endedAt: 2_000, exitCode: 2, localUrl: 'http://localhost:4000' }),
      run({ tabId: 'd', endedAt: 2_000, exitCode: 0 })
    ]
    expect(runListSummary(runs)).toEqual({ running: 2, failed: 1, ports: [':3008'] })
  })
})
