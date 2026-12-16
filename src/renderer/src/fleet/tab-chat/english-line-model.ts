// Forca fork: the English line in terminals (fleet/plans/tab-chat.md, step 4). Pure rules: is a
// typed line English or a command, and is a suggested command risky.

export type LineGuess = { english: boolean; text: string }

// Small words that commands rarely hold and English sentences nearly always do.
const FUNCTION_WORDS = new Set([
  'a',
  'an',
  'the',
  'all',
  'any',
  'every',
  'each',
  'some',
  'my',
  'our',
  'your',
  'me',
  'i',
  'we',
  'it',
  'its',
  'this',
  'that',
  'these',
  'those',
  'here',
  'there',
  'to',
  'for',
  'from',
  'of',
  'in',
  'into',
  'on',
  'with',
  'without',
  'and',
  'or',
  'but',
  'is',
  'are',
  'was',
  'were',
  'be',
  'do',
  'does',
  'did',
  'what',
  'which',
  'who',
  'why',
  'how',
  'where',
  'when',
  'please',
  'can',
  'could',
  'would',
  'should',
  'will',
  'than',
  'about',
  'biggest',
  'largest',
  'smallest',
  'newest',
  'oldest',
  'last',
  'most',
  'whatever',
  'running',
  'now'
])

// Words that start a request rather than a command.
const REQUEST_STARTS = new Set([
  'what',
  'whats',
  "what's",
  'which',
  'why',
  'how',
  'where',
  'who',
  'when',
  'show',
  'tell',
  'explain',
  'give',
  'please',
  'can',
  'could',
  'would',
  'help',
  "let's",
  'lets',
  'i',
  "i'm",
  'is',
  'are',
  'does',
  'summarize'
])

// Shell syntax that English typed at a prompt almost never has.
const SHELL_SYNTAX = /[|<>;`$\\{}[\]=*@]|&&|(^|\s)--?[A-Za-z]|(^|\s)(\.{1,2}\/|~\/|\/|\.(\s|$))|["]/

function words(line: string): string[] {
  return line
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[.,!?:]+$/, ''))
    .filter(Boolean)
}

/**
 * Whether a line typed at a shell prompt reads as English. `#` at the start always means English
 * (the shell would ignore the line anyway); its text is then the rest of the line.
 */
export function guessEnglishLine(raw: string): LineGuess {
  const line = raw.trim()
  if (line.startsWith('#')) {
    const text = line.replace(/^#+\s*/, '')
    return { english: text.length > 0, text }
  }
  const list = words(line)
  if (list.length < 3 || SHELL_SYNTAX.test(line)) {
    return { english: false, text: line }
  }
  const small = list.filter((word) => FUNCTION_WORDS.has(word)).length
  const question = line.endsWith('?')
  const request = REQUEST_STARTS.has(list[0] ?? '')
  const english = request || question || (list.length >= 4 && small >= 2)
  return { english, text: line }
}

const RISKY = [
  /(^|[\s;&|(])sudo\s/,
  /(^|[\s;&|(])rm\s+(-[A-Za-z]*[rRf][A-Za-z]*\s+)+/,
  /(^|[\s;&|(])rm\s.*\*/,
  /-exec\s+rm\b/,
  /\s-delete(\s|$)/,
  /git\s+push\b.*(--force|\s-f(\s|$))/,
  /git\s+reset\s+--hard/,
  /git\s+clean\s+-[A-Za-z]*f/,
  /git\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/,
  /git\s+branch\s+-D/,
  /(^|[\s;&|(])dd\s/,
  /(^|[\s;&|(])mkfs/,
  /(^|[\s;&|(])(shutdown|reboot|halt)(\s|$)/,
  /(^|[\s;&|(])kill(all)?\s+-(9|KILL)/,
  /(chmod|chown)\s+-R/,
  />\s*\/dev\/(sd|disk|nvme)/,
  /(curl|wget)\s[^|]*\|\s*(sudo\s+)?(sh|bash|zsh)\b/,
  /\b(drop|truncate)\s+(table|database|schema)\b/i,
  /\bdelete\s+from\b/i,
  /docker\s+(system|volume|image)\s+prune/,
  /kubectl\s+delete/,
  /:\(\)\s*\{/
]

/**
 * Whether a command can lose work or data: it then needs Enter twice. `extra` holds the user's own
 * risky words (Settings → Chat UI → Tab chat); a command holding one, in any case, counts too.
 */
export function isRiskyCommand(command: string, extra: readonly string[] = []): boolean {
  if (RISKY.some((pattern) => pattern.test(command))) {
    return true
  }
  const lower = command.toLowerCase()
  return extra.some((word) => {
    const needle = word.trim().toLowerCase()
    return needle !== '' && lower.includes(needle)
  })
}
