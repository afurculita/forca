// Forca fork: files a shell command writes, so the recap's file list also shows changes an agent
// made with `cat > file`, `tee`, `sed -i`, `perl -i` or a Python `open(file, 'w')` instead of its
// Edit and Write tools. A best guess from the command text: anything built at run time
// (`$VAR`, globs) is skipped rather than guessed.

const WRAPPERS = new Set(['sudo', 'command', 'env', 'time', 'nohup', 'exec'])
const PYTHONS = /^python(3(\.\d+)?)?$/
const SCRATCH = /^\/(dev|tmp|private\/tmp|private\/var\/folders|var\/folders)\//
const HEREDOC = /<<(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/g

type Token = { kind: 'word'; text: string; dynamic: boolean } | { kind: 'sep' | 'out' | 'in' }

type Heredoc = { line: string; body: string }

/** The shell text with heredoc bodies cut out, and the bodies kept with the line that opened them. */
function splitHeredocs(command: string): { shell: string; heredocs: Heredoc[] } {
  const lines = command.split('\n')
  const kept: string[] = []
  const heredocs: Heredoc[] = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]!
    kept.push(line)
    index++
    const markers = Array.from(line.matchAll(HEREDOC)).filter(
      (match) => line[match.index - 1] !== '<' && line[match.index + match[0].length] !== '<'
    )
    for (const marker of markers) {
      const body: string[] = []
      while (index < lines.length && lines[index]!.trim() !== marker[3]) {
        body.push(lines[index]!)
        index++
      }
      index++
      heredocs.push({ line, body: body.join('\n') })
    }
  }
  return { shell: kept.join('\n'), heredocs }
}

/** Rough shell words and operators: enough to find commands and their output files. */
function tokenize(shell: string): Token[] {
  const tokens: Token[] = []
  let word = ''
  let started = false
  let dynamic = false
  const flush = (): void => {
    if (started) {
      tokens.push({ kind: 'word', text: word, dynamic })
    }
    word = ''
    started = false
    dynamic = false
  }
  let i = 0
  while (i < shell.length) {
    const char = shell[i]!
    if (char === '\\' && i + 1 < shell.length) {
      word += shell[i + 1] === '\n' ? '' : shell[i + 1]
      started = true
      i += 2
    } else if (char === "'") {
      const end = shell.indexOf("'", i + 1)
      const stop = end === -1 ? shell.length : end
      word += shell.slice(i + 1, stop)
      started = true
      i = stop + 1
    } else if (char === '"') {
      i++
      while (i < shell.length && shell[i] !== '"') {
        if (shell[i] === '\\' && i + 1 < shell.length) {
          i++
        } else if (shell[i] === '$' || shell[i] === '`') {
          dynamic = true
        }
        word += shell[i]
        i++
      }
      started = true
      i++
    } else if (char === '#' && !started) {
      while (i < shell.length && shell[i] !== '\n') {
        i++
      }
    } else if (char === ' ' || char === '\t') {
      flush()
      i++
    } else if ('\n;|&()'.includes(char) && !(char === '&' && shell[i + 1] === '>')) {
      flush()
      tokens.push({ kind: 'sep' })
      i++
    } else if (char === '>' || (char === '&' && shell[i + 1] === '>')) {
      // `2>` and `&>` write a file too; `>&2` only points one stream at another.
      if (/^\d+$/.test(word)) {
        word = ''
        started = false
      }
      flush()
      i += char === '&' ? 2 : 1
      while (shell[i] === '>' || shell[i] === '|') {
        i++
      }
      if (shell[i] === '&') {
        tokens.push({ kind: 'in' })
        i++
      } else {
        tokens.push({ kind: 'out' })
      }
    } else if (char === '<') {
      flush()
      while (shell[i] === '<') {
        i++
      }
      tokens.push({ kind: 'in' })
    } else {
      if (char === '$' || char === '`' || char === '*' || char === '?' || char === '[') {
        dynamic = true
      }
      word += char
      started = true
      i++
    }
  }
  flush()
  return tokens
}

function normalize(path: string): string {
  const absolute = path.startsWith('/')
  const parts: string[] = []
  for (const part of path.split('/')) {
    if (part === '' || part === '.') {
      continue
    }
    if (part === '..' && parts.length > 0 && parts.at(-1) !== '..') {
      parts.pop()
    } else {
      parts.push(part)
    }
  }
  return (absolute ? '/' : '') + parts.join('/')
}

/** `null` cwd means a `cd` went somewhere unknown, so relative paths can't be placed. */
function resolve(cwd: string | null | undefined, path: string): string | null {
  if (path.startsWith('/')) {
    return normalize(path)
  }
  if (path.startsWith('~')) {
    return null
  }
  if (cwd === null) {
    return null
  }
  return normalize(cwd ? `${cwd}/${path}` : path)
}

type Word = { text: string; dynamic: boolean }

/** File arguments of `sed -i` / `perl -i`: the words left after flags and the script. */
function inPlaceFiles(args: readonly Word[], scriptFlags: ReadonlySet<string>): Word[] {
  const files: Word[] = []
  let scriptGiven = false
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!
    if (arg.text === '-i' && /^(\.\w*)?$/.test(args[i + 1]?.text ?? 'x')) {
      // macOS `sed -i '' …` and `sed -i .bak …`: the backup suffix is its own word.
      i++
      continue
    }
    if (arg.text.startsWith('-') && arg.text.length > 1) {
      const flag = arg.text.replace(/^-+/, '')
      if (scriptFlags.has(flag) || scriptFlags.has(flag.at(-1)!)) {
        scriptGiven = true
        i++
      }
      continue
    }
    if (!scriptGiven) {
      scriptGiven = true
      continue
    }
    files.push(arg)
  }
  return files
}

function isInPlace(command: string, args: readonly Word[]): boolean {
  return args.some((arg) =>
    command === 'sed'
      ? /^-[^-]*i/.test(arg.text) || arg.text.startsWith('--in-place')
      : /^-[^-e]*i/.test(arg.text)
  )
}

/** Paths a Python script opens for writing, written as a quoted string or a variable holding one. */
export function pythonWrittenPaths(code: string): string[] {
  const strings = new Map<string, string>()
  for (const match of code.matchAll(
    /\b([A-Za-z_]\w*)\s*=\s*(?:(?:pathlib\.)?Path\(\s*)?(['"])([^'"\n]+)\2/g
  )) {
    strings.set(match[1]!, match[3]!)
  }
  const value = (literal: string | undefined, name: string | undefined): string | undefined =>
    literal ?? (name ? strings.get(name) : undefined)
  const found: string[] = []
  const add = (path: string | undefined): void => {
    if (path && !found.includes(path)) {
      found.push(path)
    }
  }
  for (const match of code.matchAll(
    /\bopen\(\s*(?:(['"])([^'"\n]+)\1|([A-Za-z_]\w*))\s*,\s*(?:mode\s*=\s*)?['"][^'"]*[wax][^'"]*['"]/g
  )) {
    add(value(match[2], match[3]))
  }
  for (const match of code.matchAll(
    /\b(?:(?:pathlib\.)?Path\(\s*(?:(['"])([^'"\n]+)\1|([A-Za-z_]\w*))\s*\)|([A-Za-z_]\w*))\.write_(?:text|bytes)\(/g
  )) {
    add(value(match[2], match[3] ?? match[4]))
  }
  return found
}

/** Files one shell command writes, resolved against any `cd` it runs first. */
export function shellWrittenPaths(command: string): string[] {
  const { shell, heredocs } = splitHeredocs(command)
  const found: string[] = []
  let cwd: string | null | undefined
  const add = (path: string, dynamic = false): void => {
    if (dynamic || path === '' || path === '-') {
      return
    }
    const resolved = resolve(cwd, path)
    if (
      resolved &&
      !SCRATCH.test(resolved) &&
      resolved !== '/dev/null' &&
      !found.includes(resolved)
    ) {
      found.push(resolved)
    }
  }

  const commands: Token[][] = [[]]
  for (const token of tokenize(shell)) {
    if (token.kind === 'sep') {
      commands.push([])
    } else {
      commands.at(-1)!.push(token)
    }
  }

  for (const tokens of commands) {
    const words: Word[] = []
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]!
      const next = tokens[i + 1]
      if (token.kind === 'out' || token.kind === 'in') {
        if (next?.kind === 'word') {
          if (token.kind === 'out') {
            add(next.text, next.dynamic)
          }
          i++
        }
      } else if (token.kind === 'word') {
        words.push({ text: token.text, dynamic: token.dynamic })
      }
    }
    while (
      words.length > 0 &&
      (/^[A-Za-z_]\w*=/.test(words[0]!.text) || WRAPPERS.has(words[0]!.text))
    ) {
      words.shift()
    }
    const name = words[0]?.text.split('/').at(-1)
    const args = words.slice(1)
    if (name === 'cd') {
      const target = args.find((arg) => !arg.text.startsWith('-'))
      cwd = target && !target.dynamic ? resolve(cwd, target.text) : null
    } else if (name === 'tee') {
      for (const arg of args) {
        if (!arg.text.startsWith('-')) {
          add(arg.text, arg.dynamic)
        }
      }
    } else if ((name === 'sed' || name === 'perl') && isInPlace(name, args)) {
      const scriptFlags = new Set(name === 'sed' ? ['e', 'f', 'expression', 'file'] : ['e', 'E'])
      for (const file of inPlaceFiles(args, scriptFlags)) {
        add(file.text, file.dynamic)
      }
    } else if (name && PYTHONS.test(name)) {
      const flag = args.findIndex((arg) => arg.text === '-c')
      const inline = flag === -1 ? undefined : args[flag + 1]?.text
      const scripts = inline
        ? [inline]
        : heredocs.filter((heredoc) => /\bpython/.test(heredoc.line)).map((heredoc) => heredoc.body)
      for (const script of scripts) {
        for (const path of pythonWrittenPaths(script)) {
          add(path)
        }
      }
    }
  }
  return found
}

/** The shell line of a command tool call: Claude's `command`, Codex's `cmd`, or `bash -c` argv. */
export function shellCommandText(input: unknown): string | null {
  if (typeof input === 'string') {
    return input
  }
  if (!input || typeof input !== 'object') {
    return null
  }
  const fields = input as Record<string, unknown>
  const value = fields.command ?? fields.cmd
  if (typeof value === 'string') {
    return value
  }
  if (Array.isArray(value) && value.every((part): part is string => typeof part === 'string')) {
    const flag = value.findIndex((part) => /^-\w*c$/.test(part))
    return flag !== -1 && value[flag + 1] !== undefined ? value[flag + 1]! : value.join(' ')
  }
  return null
}
