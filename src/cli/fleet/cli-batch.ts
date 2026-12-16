// Forca fork: `orca batch` runs many commands in one CLI process, so an agent pays the
// ~160 ms CLI start once instead of per step (fleet/plans/fast-browser-actions.md).

export const BATCH_HELP = `orca batch

Usage: orca batch [--page <browserPageId>] [--json] < commands

Runs the commands read from stdin, one per line, in order, in one process.
Write each line as the words after \`orca\`, quoted as in a shell. Blank lines and lines
starting with # are skipped. The first command that fails stops the batch with its exit code.

Options:
  --page <id>   Adds --page <id> to every line that has no --page of its own
  --json        Adds --json to every line that has no --json of its own
`

export type BatchOptions = { page?: string; json: boolean }

/** Splits one line into words the way a POSIX shell would, without expansions. */
export function splitShellWords(line: string): string[] {
  const words: string[] = []
  let word = ''
  let inWord = false
  let quote: "'" | '"' | null = null
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (quote === "'") {
      if (char === "'") {
        quote = null
      } else {
        word += char
      }
    } else if (quote === '"') {
      if (char === '"') {
        quote = null
      } else if (char === '\\' && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) {
        i += 1
        word += line[i]
      } else {
        word += char
      }
    } else if (char === "'" || char === '"') {
      quote = char
      inWord = true
    } else if (char === '\\' && i + 1 < line.length) {
      i += 1
      word += line[i]
      inWord = true
    } else if (char === ' ' || char === '\t') {
      if (inWord) {
        words.push(word)
        word = ''
        inWord = false
      }
    } else {
      word += char
      inWord = true
    }
  }
  if (quote) {
    throw new Error(`Unclosed ${quote} quote in: ${line}`)
  }
  if (inWord) {
    words.push(word)
  }
  return words
}

/** The batch's own flags, read from its arguments. */
export function readBatchOptions(argv: readonly string[]): BatchOptions | 'help' {
  const options: BatchOptions = { json: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') {
      return 'help'
    }
    if (arg === '--json') {
      options.json = true
    } else if (arg === '--page' && i + 1 < argv.length) {
      i += 1
      options.page = argv[i]
    } else {
      throw new Error(`orca batch does not take ${arg}; put it on the command lines instead`)
    }
  }
  return options
}

/** Each stdin line as the argv of one command, with the batch's flags added. */
export function batchCommandLines(input: string, options: BatchOptions): string[][] {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const words = splitShellWords(line)
      if (words[0] === 'orca') {
        words.shift()
      }
      if (options.page && !words.includes('--page')) {
        words.push('--page', options.page)
      }
      if (options.json && !words.includes('--json')) {
        words.push('--json')
      }
      return words
    })
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function runCliBatch(
  argv: readonly string[],
  runOne: (commandArgv: string[]) => Promise<void>
): Promise<void> {
  let commands: string[][]
  try {
    const options = readBatchOptions(argv)
    if (options === 'help') {
      process.stdout.write(BATCH_HELP)
      return
    }
    if (process.stdin.isTTY) {
      throw new Error('orca batch reads its commands from stdin; pipe them in or use a heredoc')
    }
    commands = batchCommandLines(await readStdin(), options)
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
    return
  }
  for (const command of commands) {
    if (command[0] === 'batch') {
      process.stderr.write('orca batch cannot run another batch\n')
      process.exitCode = 1
      return
    }
    process.exitCode = undefined
    await runOne(command)
    const code = process.exitCode
    if (code !== undefined && code !== 0) {
      return
    }
  }
}
