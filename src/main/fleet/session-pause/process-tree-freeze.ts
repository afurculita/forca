// Forca fork: SIGSTOP/SIGCONT a chat agent's whole process tree (fleet/plans/pause-session.md).
// The provider launcher and its owner-pipe watcher stay running: they reap and back stop the group.
import { basename } from 'node:path'
import { runProcess } from '@orca/process-host'
import { readWindowsProcessIdentityTableFresh } from '../../windows/windows-process-table'
import { setWindowsProcessesSuspended } from './windows-process-suspend'

type ProcessRow = { pid: number; ppid: number; pgid: number; command: string }

const KEEP_RUNNING = new Set(['orca-provider-exec'])

async function readProcessRows(): Promise<ProcessRow[]> {
  if (process.platform === 'win32') {
    // Windows has no process groups; pgid 0 matches no tree member.
    const rows = await readWindowsProcessIdentityTableFresh()
    return rows.map((row) => ({
      pid: row.pid,
      ppid: row.ppid,
      pgid: 0,
      command: row.name.replace(/\.exe$/i, '')
    }))
  }
  const result = await runProcess({
    program: 'ps',
    args: ['-A', '-o', 'pid=,ppid=,pgid=,comm='],
    env: { ...process.env, LC_ALL: 'C' },
    timeoutMs: 5_000,
    maxOutputBytes: 8 * 1024 * 1024
  })
  const rows: ProcessRow[] = []
  for (const line of result.stdout.split('\n')) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/.exec(line)
    if (match) {
      rows.push({
        pid: Number(match[1]),
        ppid: Number(match[2]),
        pgid: Number(match[3]),
        command: match[4].trim()
      })
    }
  }
  return rows
}

/** The root and its descendants, nearest first, plus members of groups led by one of them. */
export function processTreeOf(rootPid: number, rows: readonly ProcessRow[]): number[] {
  const children = new Map<number, ProcessRow[]>()
  for (const row of rows) {
    const list = children.get(row.ppid) ?? []
    list.push(row)
    children.set(row.ppid, list)
  }
  const root = rows.find((row) => row.pid === rootPid)
  if (!root) {
    return []
  }
  const seen = new Set<number>([rootPid])
  const order: ProcessRow[] = [root]
  for (let index = 0; index < order.length; index++) {
    for (const child of children.get(order[index].pid) ?? []) {
      if (!seen.has(child.pid)) {
        seen.add(child.pid)
        order.push(child)
      }
    }
  }
  // A tool that setsid'd stays in a group one of the tree's processes leads.
  for (const row of rows) {
    if (!seen.has(row.pid) && seen.has(row.pgid) && row.pgid !== row.pid) {
      seen.add(row.pid)
      order.push(row)
    }
  }
  const self = new Set([process.pid, process.ppid])
  return order
    .filter((row) => !self.has(row.pid) && !KEEP_RUNNING.has(basename(row.command)))
    .map((row) => row.pid)
}

function signal(pid: number, name: 'SIGSTOP' | 'SIGCONT'): boolean {
  try {
    process.kill(pid, name)
    return true
  } catch {
    return false
  }
}

async function signalAll(pids: readonly number[], stop: boolean): Promise<number[]> {
  if (process.platform === 'win32') {
    return setWindowsProcessesSuspended(pids, stop)
  }
  return pids.filter((pid) => signal(pid, stop ? 'SIGSTOP' : 'SIGCONT'))
}

/** Stops the agent first so it cannot react to its children stopping; a second pass catches forks. */
export async function freezeProcessTree(rootPid: number): Promise<number[]> {
  const frozen = new Set<number>()
  for (let pass = 0; pass < 2; pass++) {
    const fresh = processTreeOf(rootPid, await readProcessRows()).filter((pid) => !frozen.has(pid))
    for (const pid of await signalAll(fresh, true)) {
      frozen.add(pid)
    }
  }
  return [...frozen]
}

/** Resumes children before the agent, so its first look sees them running. */
export async function thawProcessTree(rootPid: number, frozen: readonly number[]): Promise<void> {
  // A Windows resume undoes one suspend, so only the processes this pause suspended get one.
  if (process.platform === 'win32') {
    await signalAll(frozen.toReversed(), false)
    return
  }
  const tree = processTreeOf(rootPid, await readProcessRows().catch(() => []))
  const all = [...new Set([...frozen, ...tree])]
  const order = tree.toReversed()
  for (const pid of all) {
    if (!order.includes(pid)) {
      order.unshift(pid)
    }
  }
  await signalAll(order, false)
}
