// Forca fork: which argv the precompiled `orca-fast` client runs itself. Anything else, and
// anything that selects a remote host, goes to the full CLI so its output stays the same.
import {
  normalizeCommandPositionals,
  parseArgs,
  resolveHelpPath,
  validateCommandAndFlags
} from '../arguments/args'
import { specPaths } from '../discovery/command-spec'
import type { CommandHandler } from '../dispatch/dispatch'
import { BROWSER_ADVANCED_COMMAND_SPECS } from '../specs/browser-advanced'
import { BROWSER_BASIC_COMMAND_SPECS } from '../specs/browser-basic'
import { BROWSER_INTERACT_HANDLERS } from '../browser/browser-interact'
import { BROWSER_NAV_HANDLERS } from '../browser/browser-nav'
import { BROWSER_TAB_HANDLERS } from '../browser/browser-tab'
import { REMOTE_RUNTIME_SELECTOR_ENV_KEYS } from '../../shared/agent-session/lifecycle/launch/agent-session-caller-env'

// Keyed like upstream's browser-handler-groups: browser commands live under `orca browser`.
function browserCommandKey(key: string): string {
  return key === 'open-url' || key.startsWith('browser ') ? key : `browser ${key}`
}

export const FAST_BROWSER_HANDLERS: Readonly<Record<string, CommandHandler>> = Object.fromEntries(
  Object.entries({
    ...BROWSER_INTERACT_HANDLERS,
    ...BROWSER_NAV_HANDLERS,
    ...BROWSER_TAB_HANDLERS
  }).map(([key, handler]) => [browserCommandKey(key), handler])
)

export const FAST_BROWSER_SPECS = [
  ...BROWSER_BASIC_COMMAND_SPECS,
  ...BROWSER_ADVANCED_COMMAND_SPECS
].filter((spec) => Object.hasOwn(FAST_BROWSER_HANDLERS, spec.path.join(' ')))

const FAST_BROWSER_PATHS = FAST_BROWSER_SPECS.flatMap(specPaths)

/** Flags that pick another host; the full CLI resolves them. */
const HOST_FLAGS = ['host', 'environment', 'pairing-code', 'on']

export function parseFastBrowserArgs(argv: string[]) {
  return normalizeCommandPositionals(
    FAST_BROWSER_SPECS,
    parseArgs(argv, FAST_BROWSER_PATHS, FAST_BROWSER_SPECS)
  )
}

export function getFastBrowserRoute(
  argv: string[],
  env: NodeJS.ProcessEnv = process.env
): 'browser' | 'batch' | 'full' {
  if (REMOTE_RUNTIME_SELECTOR_ENV_KEYS.some((key) => env[key])) {
    return 'full'
  }
  if (argv[0] === 'batch') {
    return 'batch'
  }
  if (argv.includes('--')) {
    return 'full'
  }
  const parsed = parseFastBrowserArgs(argv)
  if (
    parsed.commandPath.length === 0 ||
    resolveHelpPath(parsed) !== null ||
    HOST_FLAGS.some((flag) => parsed.flags.has(flag))
  ) {
    return 'full'
  }
  try {
    validateCommandAndFlags(FAST_BROWSER_SPECS, parsed)
  } catch {
    // The full CLI owns suggestions and errors for unsupported arguments.
    return 'full'
  }
  return 'browser'
}
