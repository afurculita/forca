import { describe, expect, it } from 'vitest'
import {
  COMMAND_OUTPUT_TASK_ID,
  cleanCommandOutput,
  lastCommandOutputLine
} from './command-output-text'

describe('command output text', () => {
  it('drops colour codes and keeps the last draw of a progress line', () => {
    const raw = '\x1b[32mok\x1b[0m build\nprogress 10%\rprogress 50%\rprogress 100%\n'
    expect(cleanCommandOutput(raw, false)).toBe('ok build\nprogress 100%')
  })

  it('drops the partial first line of a cut read', () => {
    expect(cleanCommandOutput('tial line\nwhole line\n', true)).toBe('whole line')
    expect(cleanCommandOutput('only line', true)).toBe('only line')
  })

  it('finds the last line with text', () => {
    expect(lastCommandOutputLine('a\nb\n\n  \n')).toBe('b')
    expect(lastCommandOutputLine('\n \n')).toBeNull()
  })

  it('accepts only plain task ids', () => {
    expect(COMMAND_OUTPUT_TASK_ID.test('bt8f3rjs8')).toBe(true)
    expect(COMMAND_OUTPUT_TASK_ID.test('../etc/passwd')).toBe(false)
    expect(COMMAND_OUTPUT_TASK_ID.test('a/b')).toBe(false)
  })
})
