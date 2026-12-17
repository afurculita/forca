// Forca fork: `orca browse` runs a lean agent whose `orca` is locked to one browser page
// (ORCA_BROWSE_LOCK_PAGE). Under the lock the CLI runs only commands that act on that page, so text
// on a web page cannot steer the agent into terminals, other tabs, files or other Orca state.
import { RuntimeClientError } from '../../runtime/connection/types'

export const BROWSE_LOCK_ENV = 'ORCA_BROWSE_LOCK_PAGE'

/** First words of the commands a locked `orca` runs. All act on the one page, or batch them. */
export const BROWSE_LOCK_COMMANDS: readonly string[] = [
  'back',
  'batch',
  'check',
  'clear',
  'click',
  'dblclick',
  'drag',
  'eval',
  'fill',
  'find',
  'focus',
  'forward',
  'get',
  'goto',
  'highlight',
  'hover',
  'inserttext',
  'is',
  'keypress',
  'reload',
  'scroll',
  'scrollintoview',
  'select',
  'select-all',
  'snapshot',
  'type',
  'uncheck',
  'wait'
]

const ALLOWED = new Set(BROWSE_LOCK_COMMANDS)

/** The page `orca` is locked to, or null when it is not. */
export function browseLockPage(env: NodeJS.ProcessEnv = process.env): string | null {
  const page = env[BROWSE_LOCK_ENV]
  return typeof page === 'string' && page.length > 0 ? page : null
}

function refuse(message: string): RuntimeClientError {
  return new RuntimeClientError('browse_locked', message)
}

/**
 * Refuses a command a locked `orca` must not run, and points every other one at the locked page.
 * A no-op without the lock.
 */
export function enforceBrowseLock(
  commandPath: readonly string[],
  flags: Map<string, string | boolean>,
  env: NodeJS.ProcessEnv = process.env
): void {
  const page = browseLockPage(env)
  if (page === null) {
    return
  }
  const command = commandPath.join(' ')
  if (!ALLOWED.has(commandPath[0] ?? '')) {
    throw refuse(`Here orca runs only commands on this page; \`orca ${command}\` is not one.`)
  }
  const asked = flags.get('page')
  if (asked !== undefined && asked !== page) {
    throw refuse(`Here orca works only on page ${page}; leave out --page.`)
  }
  flags.set('page', page)
  const url = flags.get('url')
  // A file:// or other local page would let the agent read files off this Mac.
  if (commandPath[0] === 'goto' && typeof url === 'string' && !/^https?:\/\//i.test(url)) {
    throw refuse('Here goto opens only http and https pages.')
  }
}

/** True for the commands cli-main.ts runs before it parses, which a locked `orca` must refuse. */
export function browseLockBlocksEarly(
  argv: readonly string[],
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return (
    browseLockPage(env) !== null && ['agent-teams-tmux', 'claude-teams'].includes(argv[0] ?? '')
  )
}
