import { runProcess } from '@orca/process-host'
import { ipcMain } from 'electron'
import { listRegisteredPtys } from '../../memory/pty-registry'
import {
  FLEET_DEV_SERVER_CHANNELS,
  type FleetDevServerInfo
} from '../../../shared/fleet/dev-server'
import { findOwningPty, isForegroundJob, parseProcessRows } from './dev-server-process'

const PS_TIMEOUT_MS = 3_000

async function readProcessTable(): Promise<string | null> {
  try {
    const result = await runProcess({
      program: 'ps',
      args: ['-A', '-o', 'pid=,ppid=,pgid=,tpgid=,etime=,command='],
      timeoutMs: PS_TIMEOUT_MS,
      maxOutputBytes: 16 * 1024 * 1024
    })
    return result.timedOut || result.code !== 0 ? null : result.stdout
  } catch {
    return null
  }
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
  const ptys = listRegisteredPtys()
  const ptyIdByShellPid = new Map<number, string>()
  for (const pty of ptys) {
    if (pty.pid != null) {
      ptyIdByShellPid.set(pty.pid, pty.ptyId)
    }
  }
  const ptyId = findOwningPty(rows, pid, ptyIdByShellPid)
  return {
    startedAt: row.elapsedSeconds === null ? null : Date.now() - row.elapsedSeconds * 1000,
    commandLine: row.command || null,
    ptyId,
    ptyWorktreeId: ptys.find((pty) => pty.ptyId === ptyId)?.worktreeId ?? null,
    foreground: isForegroundJob(row)
  }
}

export function registerDevServerInfoIpc(): void {
  ipcMain.handle(FLEET_DEV_SERVER_CHANNELS.info, (_event, pid: unknown) =>
    typeof pid === 'number' ? readDevServerInfo(pid) : null
  )
}
