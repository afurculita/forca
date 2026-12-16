import { afterEach, describe, expect, it } from 'vitest'
import { batchCommandLines, readBatchOptions, runCliBatch, splitShellWords } from './cli-batch'

describe('splitShellWords', () => {
  it('splits on spaces and keeps quoted text whole', () => {
    expect(splitShellWords(`fill --selector 'input[aria-label="Search"]' --value "a b"`)).toEqual([
      'fill',
      '--selector',
      'input[aria-label="Search"]',
      '--value',
      'a b'
    ])
  })

  it('reads backslash escapes and empty quoted words', () => {
    expect(splitShellWords(`type --input a\\ b "say \\"hi\\"" ''`)).toEqual([
      'type',
      '--input',
      'a b',
      'say "hi"',
      ''
    ])
  })

  it('refuses an unclosed quote', () => {
    expect(() => splitShellWords(`fill --value 'oops`)).toThrow(/Unclosed/)
  })
})

describe('batchCommandLines', () => {
  it('skips blank and comment lines, drops a leading orca, and adds the batch flags', () => {
    const input = `# search\n\norca fill --selector '#q' --value hi\nkeypress --key Enter --page other --json\n`
    expect(batchCommandLines(input, { page: 'p1', json: true })).toEqual([
      ['fill', '--selector', '#q', '--value', 'hi', '--page', 'p1', '--json'],
      ['keypress', '--key', 'Enter', '--page', 'other', '--json']
    ])
  })
})

describe('readBatchOptions', () => {
  it('reads --page and --json, and refuses anything else', () => {
    expect(readBatchOptions(['--page', 'p1', '--json'])).toEqual({ page: 'p1', json: true })
    expect(readBatchOptions(['--help'])).toBe('help')
    expect(() => readBatchOptions(['--worktree', 'x'])).toThrow(/does not take --worktree/)
  })
})

describe('runCliBatch', () => {
  afterEach(() => {
    process.exitCode = undefined
  })

  it('stops at the first command that fails', async () => {
    const stdin = process.stdin as unknown as { isTTY?: boolean; [Symbol.asyncIterator]: unknown }
    const originalIterator = stdin[Symbol.asyncIterator]
    stdin[Symbol.asyncIterator] = async function* () {
      yield Buffer.from('click --element @e1\nbad\nclick --element @e2\n')
    }
    const ran: string[][] = []
    try {
      await runCliBatch([], async (command) => {
        ran.push(command)
        if (command[0] === 'bad') {
          process.exitCode = 2
        }
      })
    } finally {
      stdin[Symbol.asyncIterator] = originalIterator
    }
    expect(ran).toEqual([['click', '--element', '@e1'], ['bad']])
    expect(process.exitCode).toBe(2)
  })
})
