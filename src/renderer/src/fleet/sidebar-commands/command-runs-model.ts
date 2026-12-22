// Forca fork: the plain rules behind the sidebar's command cards (fleet/plans/sidebar-commands.md).
// A run is one press of a quick command; it lives in its own terminal tab until that tab closes.

export type CommandRun = {
  /** The terminal tab the command runs in. */
  tabId: string
  worktreeId: string
  /** The quick command's history key, so the bar can show it as the last one run. */
  commandKey: string
  label: string
  /** The shell text that was sent. */
  command: string
  startedAt: number
  endedAt: number | null
  /** Null while running, and when the shell did not say how it ended. */
  exitCode: number | null
  /** The person pressed Stop. */
  stopped: boolean
  /** The latest non-empty output line, read from the terminal. */
  lastLine: string
  /** A local address the command printed, such as a dev server's. */
  localUrl: string | null
  /** The person closed the card; the run itself goes on. */
  dismissed: boolean
}

export type CommandRunState = 'running' | 'passed' | 'failed' | 'stopped'

/** Ctrl+C makes most shells report 130; a stop the person asked for counts as stopped either way. */
const INTERRUPTED_EXIT_CODES = new Set([130, 143])

export function commandRunState(run: CommandRun): CommandRunState {
  if (run.endedAt === null) {
    return 'running'
  }
  if (run.stopped || (run.exitCode !== null && INTERRUPTED_EXIT_CODES.has(run.exitCode))) {
    return 'stopped'
  }
  return run.exitCode === null || run.exitCode === 0 ? 'passed' : 'failed'
}

/** Cards show running and failed runs. Passed and stopped runs only mark the run bar. */
export function commandRunHasCard(run: CommandRun): boolean {
  if (run.dismissed) {
    return false
  }
  const state = commandRunState(run)
  return state === 'running' || state === 'failed'
}

export function commandRunElapsed(run: CommandRun, now: number): string {
  const seconds = Math.max(0, Math.round(((run.endedAt ?? now) - run.startedAt) / 1000))
  if (seconds < 60) {
    return `${seconds}s`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes}m ${seconds % 60}s`
  }
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

// Escape sequences that survive in some buffers, and the box-drawing frames dev servers print.
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;?]*[A-Za-z]`, 'g')
const FRAME_ONLY = /^[\s│┃|─━┌┐└┘╭╮╰╯]*$/

/** The last line of output worth showing, trimmed. Skips the shell prompt the command left behind. */
export function lastOutputLine(text: string, command: string): string {
  const lines = text.replace(ANSI, '').split('\n')
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].trim()
    if (!line || FRAME_ONLY.test(line)) {
      continue
    }
    // The echoed command line and an empty prompt are not output.
    if (command && line.endsWith(command.trim())) {
      continue
    }
    if (/(?:^|\s)[%$#❯›>]$/.test(line)) {
      continue
    }
    return line.length > 200 ? `${line.slice(0, 200)}…` : line
  }
  return ''
}

const LOCAL_URL =
  /\bhttps?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\])(?::\d{2,5})?(?:\/[^\s'"<>)\]]*)?/g

/** The first local address in the output, with 0.0.0.0 and [::] turned into localhost. */
export function findLocalUrl(text: string): string | null {
  const match = text.replace(ANSI, '').match(LOCAL_URL)
  if (!match) {
    return null
  }
  return match[0].replace(/\/\/(?:0\.0\.0\.0|\[::1?\])/, '//localhost').replace(/[.,;:]+$/, '')
}

/** "localhost:5173" for the card's Open button. */
export function localUrlLabel(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.port ? `:${parsed.port}` : parsed.hostname
  } catch {
    return url
  }
}

const FIX_OUTPUT_LINES = 80

/** What the room's agent is asked when the person presses "Ask agent to fix". */
export function fixRequestPrompt(run: CommandRun, output: string): string {
  const tail = output.replace(ANSI, '').trimEnd().split('\n').slice(-FIX_OUTPUT_LINES).join('\n')
  const ending = run.exitCode === null ? 'It failed.' : `It failed with exit code ${run.exitCode}.`
  return [
    `I ran the quick command "${run.label}" (\`${run.command}\`). ${ending}`,
    'Find out why and fix it, then run it again to check.',
    '',
    'The end of its output:',
    '```',
    tail || '(no output was captured)',
    '```'
  ].join('\n')
}

/** The dev apps (by quick command key) that have no running run yet, in the order they were marked. */
export function devAppKeysToStart(
  devAppKeys: readonly string[],
  runs: readonly CommandRun[]
): string[] {
  const running = new Set(
    runs.filter((run) => commandRunState(run) === 'running').map((run) => run.commandKey)
  )
  return devAppKeys.filter((key) => !running.has(key))
}

/** What the folded run list says in one line: counts and the dev servers' ports. */
export function runListSummary(runs: readonly CommandRun[]): {
  running: number
  failed: number
  ports: string[]
} {
  let running = 0
  let failed = 0
  const ports: string[] = []
  for (const run of runs) {
    const state = commandRunState(run)
    if (state === 'running') {
      running += 1
      if (run.localUrl) {
        ports.push(localUrlLabel(run.localUrl))
      }
    } else if (state === 'failed') {
      failed += 1
    }
  }
  return { running, failed, ports }
}
