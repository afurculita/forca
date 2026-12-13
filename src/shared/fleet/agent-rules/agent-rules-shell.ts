// How a shell command reads for the rules: the simple commands it runs, and whether any part hides
// a command the rules can't see whole (`$(…)`, backticks, `sh -c …`). The look-around splitter
// (src/main/bots/bot-look-around-shell-syntax.ts) refuses pipes and double quotes outright; rules
// must read them, so this one splits at every operator and only marks what it can't read.

export type AgentRuleShellParts = {
  /** Each simple command, trimmed, with runs of blanks folded to one space. */
  parts: string[]
  /** Some part runs a command inside another (`$(…)`, backticks, `sh -c`): never allowed whole. */
  opaque: boolean
}

const BLANKS = /[ \t]+/g
const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"(?:[^"\\]|\\.)*"|[^\s'"]*)[ \t]+/
/** Words that run the rest of the line as a command of its own. */
const RUNNER_WORDS = new Set([
  'sudo',
  'doas',
  'env',
  'command',
  'builtin',
  'exec',
  'nohup',
  'time',
  'nice',
  'xargs',
  'caffeinate'
])
const SHELL_WRAPPER =
  /^(?:\S*\/)?(?:ba|z|da|k|fi)?sh[ \t]+(?:-[A-Za-z]+[ \t]+)*-[A-Za-z]*c[A-Za-z]*[ \t]+(.+)$/s

function fold(part: string): string {
  return part.replace(BLANKS, ' ').trim()
}

/** Splits at `;`, `&&`, `||`, `|`, `&`, newlines and parentheses outside quotes. `$(`, backticks
 *  and process substitution start a part of their own and mark the command opaque. */
function splitOperators(command: string): AgentRuleShellParts {
  const parts: string[] = []
  let current = ''
  let quote: "'" | '"' | null = null
  let opaque = false
  const cut = (): void => {
    parts.push(current)
    current = ''
  }
  for (let index = 0; index < command.length; index++) {
    const char = command[index]
    const next = command[index + 1]
    if (quote === "'") {
      if (char === "'") {
        quote = null
      }
      current += char
      continue
    }
    if (char === '\\' && next !== undefined) {
      current += char + next
      index++
      continue
    }
    // Expansions run inside double quotes too.
    if (char === '`' || (char === '$' && next === '(') || ('<>'.includes(char) && next === '(')) {
      opaque = true
      cut()
      index += char === '`' ? 0 : 1
      continue
    }
    if (quote === '"') {
      if (char === '"') {
        quote = null
      }
      current += char
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      current += char
      continue
    }
    if (';&|\n\r()'.includes(char)) {
      // `>&2`, `2>&1` and `&>` are redirects, not operators.
      if (char === '&' && (current.endsWith('>') || next === '>')) {
        current += char
        continue
      }
      cut()
      continue
    }
    current += char
  }
  cut()
  return { parts: parts.map(fold).filter(Boolean), opaque }
}

/** The text inside one pair of matching outer quotes, or the text as it is. */
function unquote(text: string): string {
  const trimmed = text.trim()
  const first = trimmed[0]
  if ((first === "'" || first === '"') && trimmed.length > 1 && trimmed.endsWith(first)) {
    const inner = trimmed.slice(1, -1)
    return first === '"' ? inner.replace(/\\(["\\$`])/g, '$1') : inner
  }
  return trimmed
}

/** The command a `sh -c '…'` wrapper runs, or null when the part isn't one. */
export function shellWrapperScript(part: string): string | null {
  const wrapped = SHELL_WRAPPER.exec(part.trim())
  return wrapped ? unquote(wrapped[1]) : null
}

/** A command's parts. A whole command that is only a shell wrapper is read through, as Codex shows
 *  every command (`/bin/zsh -lc '…'`); a wrapper further in marks the command opaque. */
export function agentRuleShellParts(command: string, depth = 0): AgentRuleShellParts {
  const whole = depth < 3 ? shellWrapperScript(command) : null
  if (whole !== null) {
    return agentRuleShellParts(whole, depth + 1)
  }
  const split = splitOperators(command)
  const parts: string[] = []
  let opaque = split.opaque
  for (const part of split.parts) {
    parts.push(part)
    const inner = depth < 3 ? shellWrapperScript(stripRunners(part)) : null
    if (inner !== null) {
      opaque = true
      parts.push(...agentRuleShellParts(inner, depth + 1).parts)
    }
  }
  return { parts, opaque }
}

/** Leading `NAME=value` words a shell reads as the command's environment. */
export function stripEnvAssignments(part: string): string {
  let rest = part
  for (let match = ENV_ASSIGNMENT.exec(rest); match; match = ENV_ASSIGNMENT.exec(rest)) {
    rest = rest.slice(match[0].length)
  }
  return rest
}

/** The command after its environment and runner words (`sudo`, `env`, `xargs`…), as first read. */
export function stripRunners(part: string): string {
  return runnerReadings(part)[0] ?? part
}

/**
 * Every way the command after its runner words may read. A runner's short flag may or may not take
 * a value (`sudo -u root rm`, `env -i rm`), so both readings are kept. Used only to find a deny or
 * an ask: an allow never reaches past what was written.
 */
export function runnerReadings(part: string, depth = 0): string[] {
  const rest = stripEnvAssignments(part)
  const [word, ...words] = rest.split(' ')
  if (depth > 4 || !RUNNER_WORDS.has(word ?? '')) {
    return [rest]
  }
  const readings = new Set<string>()
  const walk = (index: number): void => {
    const flag = words[index]
    // Why 12: a runner's own flags are few; past that the branches would only add cost.
    if (flag === undefined || index > 12) {
      return
    }
    if (!flag.startsWith('-')) {
      for (const reading of runnerReadings(words.slice(index).join(' '), depth + 1)) {
        readings.add(reading)
      }
      return
    }
    walk(index + 1)
    if (/^-[A-Za-z]$/.test(flag)) {
      walk(index + 2)
    }
  }
  walk(0)
  return readings.size > 0 ? [...readings] : [rest]
}
