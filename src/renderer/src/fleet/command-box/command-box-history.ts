// Forca fork (fleet/plans/command-box.md, step 6): the messages sent from the box, newest first,
// for its grey suggestion: type the start of one and the rest shows in grey; Tab takes it.
// Kept on this machine only, in local storage.

const KEY = 'forca.commandBox.history.v1'
const MAX = 50
/** Fewer letters match too many messages to be worth a guess. */
const MIN_TYPED = 3

function read(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

let history: string[] | null = null

export function commandBoxHistory(): readonly string[] {
  history ??= read()
  return history
}

/** Notes a sent message; one line long ones only, the box suggests nothing else. */
export function rememberCommandBoxMessage(text: string): void {
  const message = text.trim()
  if (!message || message.includes('\n')) {
    return
  }
  history = [message, ...commandBoxHistory().filter((item) => item !== message)].slice(0, MAX)
  try {
    window.localStorage.setItem(KEY, JSON.stringify(history))
  } catch {
    // Private storage can refuse; suggestions then last until a restart.
  }
}

/**
 * The sent message that starts with `typed`, newest first, or null. Only for plain text on one
 * line: a sigil, a pill or a second line means something else is being written.
 */
export function commandBoxSuggestion(
  typed: string,
  past: readonly string[],
  pills = 0
): string | null {
  if (pills > 0 || typed.trim().length < MIN_TYPED || typed.includes('\n')) {
    return null
  }
  if (/^\s*[/@#!=]/.test(typed)) {
    return null
  }
  const lower = typed.toLowerCase()
  return (
    past.find(
      (message) => message.length > typed.length && message.toLowerCase().startsWith(lower)
    ) ?? null
  )
}
