// Pure parsing for dev-server-info.ts, kept apart so tests need no Electron or child process.

export type ProcessRow = {
  pid: number
  ppid: number
  pgid: number
  tpgid: number
  elapsedSeconds: number | null
  command: string
}

/** `ps` elapsed time: `[[dd-]hh:]mm:ss`. Null for anything else. */
export function parseElapsedSeconds(value: string): number | null {
  const match = /^(?:(?:(\d+)-)?(\d+):)?(\d+):(\d+)$/.exec(value.trim())
  if (!match) {
    return null
  }
  const [, days, hours, minutes, seconds] = match
  return (
    Number(days ?? 0) * 86_400 + Number(hours ?? 0) * 3_600 + Number(minutes) * 60 + Number(seconds)
  )
}

/** Rows of `ps -A -o pid=,ppid=,pgid=,tpgid=,etime=,command=`. */
export function parseProcessRows(output: string): ProcessRow[] {
  const rows: ProcessRow[] = []
  for (const line of output.split('\n')) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(-?\d+)\s+(\S+)\s+(.*)$/.exec(line)
    if (!match) {
      continue
    }
    rows.push({
      pid: Number(match[1]),
      ppid: Number(match[2]),
      pgid: Number(match[3]),
      tpgid: Number(match[4]),
      elapsedSeconds: parseElapsedSeconds(match[5]),
      command: match[6].trim()
    })
  }
  return rows
}

const MAX_ANCESTORS = 64

export type OwningShell = {
  ptyId: string
  /** The shell's direct child on the way to `pid`: the command the user typed, e.g. `pnpm dev`. */
  launchPid: number
}

/** The terminal whose shell is an ancestor of `pid`. `ptyIdByShellPid` maps shell pid to pty. */
export function findOwningShell(
  rows: readonly ProcessRow[],
  pid: number,
  ptyIdByShellPid: ReadonlyMap<number, string>
): OwningShell | null {
  const parentOf = new Map(rows.map((row) => [row.pid, row.ppid]))
  let child = pid
  let current = parentOf.get(pid)
  for (let step = 0; current !== undefined && current > 1 && step < MAX_ANCESTORS; step++) {
    const ptyId = ptyIdByShellPid.get(current)
    if (ptyId) {
      return { ptyId, launchPid: child }
    }
    child = current
    current = parentOf.get(current)
  }
  return null
}

/** `lsof -Fn` output for one process's cwd: the `n` line holds the path. */
export function parseLsofCwd(output: string): string | null {
  const line = output.split('\n').find((entry) => entry.startsWith('n'))
  return line ? line.slice(1) || null : null
}

/** A process is in front in its terminal when its group is the terminal's front group. */
export function isForegroundJob(row: ProcessRow): boolean {
  return row.tpgid > 0 && row.pgid === row.tpgid
}
