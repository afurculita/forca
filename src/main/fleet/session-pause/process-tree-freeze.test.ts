import { execFileSync, spawn } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { freezeProcessTree, processTreeOf, thawProcessTree } from './process-tree-freeze'

const row = (pid: number, ppid: number, pgid: number, command = 'node') => ({
  pid,
  ppid,
  pgid,
  command
})

describe('processTreeOf', () => {
  it('takes the tree and setsid groups it leads, never the launcher, watcher, parent or Forca', () => {
    const rows = [
      row(process.pid, 1, process.pid, 'Electron'),
      row(10, process.pid, 10, '/opt/forca/bin/orca-provider-exec'),
      row(11, 10, 11, 'claude'),
      row(12, 11, 11, '/opt/forca/bin/orca-provider-exec'),
      row(13, 11, 13, 'zsh'),
      row(14, 1, 13, 'node'),
      row(15, 1, 15, 'unrelated')
    ]
    expect(processTreeOf(10, rows)).toEqual([11, 13, 14])
  })
})

const stateOf = (pid: number): string =>
  execFileSync('ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8' }).trim()

describe.skipIf(process.platform === 'win32')('freezeProcessTree', () => {
  it('stops and resumes a live tree', async () => {
    const root = spawn('/bin/sh', ['-c', 'sleep 30 & sleep 30; wait'], { stdio: 'ignore' })
    await new Promise((resolve) => setTimeout(resolve, 300))
    try {
      const frozen = await freezeProcessTree(root.pid!)
      expect(frozen.length).toBeGreaterThanOrEqual(3)
      expect(frozen.every((pid) => stateOf(pid).startsWith('T'))).toBe(true)
      await thawProcessTree(root.pid!, frozen)
      expect(frozen.some((pid) => stateOf(pid).startsWith('T'))).toBe(false)
    } finally {
      execFileSync('pkill', ['-P', String(root.pid)])
      root.kill()
    }
  })
})
