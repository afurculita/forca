import { execFile } from 'node:child_process'
import { ipcMain } from 'electron'
import { listRegisteredPtys } from '../../memory/pty-registry'
import {
  FLEET_DEV_SERVER_CHANNELS,
  type FleetDevServerInfo
} from '../../../shared/fleet/dev-server'
import { findOwningPty, isForegroundJob, parseProcessRows } from './dev-server-process'

const PS_TIMEOUT_MS = 3_000

function readProcessTable(): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(
      'ps',
      ['-A', '-o', 'pid=,ppid=,pgid=,tpgid=,etime=,command='],
      { timeout: PS_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 },
      (error, stdout) => resolve(error ? null : stdout)
    )
  })
}

export async function readDevServerInfo(pid: number): Promise<FleetDevServerInfo | null> {
  if (process.platform === 'win32' || !Number.isInteger(pid) || pid <= 1) {
    return null
  }
  const output = await readProcessTable()
  if (output === null) {
    return null
  }
  const rows = parseProcessRows(output)
  const row = rows.find((entry) => entry.pid === pid)
  if (!row) {
    return null
  }
  const ptyIdByShellPid = new Map<number, string>()
  for (const pty of listRegisteredPtys()) {
    if (pty.pid != null) {
      ptyIdByShellPid.set(pty.pid, pty.ptyId)
    }
  }
  return {
    startedAt: row.elapsedSeconds === null ? null : Date.now() - row.elapsedSeconds * 1000,
    commandLine: row.command || null,
    ptyId: findOwningPty(rows, pid, ptyIdByShellPid),
    foreground: isForegroundJob(row)
  }
}

export function registerDevServerInfoIpc(): void {
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.info, (_event, pid: unknown) =>
    typeof pid === 'number' ? readDevServerInfo(pid) : null
  )
}
