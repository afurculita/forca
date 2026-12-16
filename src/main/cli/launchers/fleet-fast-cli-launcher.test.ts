// Forca fork: the dev launcher sends browser commands to orca-fast when it is built.
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { buildUnixCliLauncher } from './cli-dev-launcher'

const dir = mkdtempSync(path.join(tmpdir(), 'orca-fast-launcher-'))
const cliDir = path.join(dir, 'cli')
mkdirSync(cliDir)
const electron = path.join(dir, 'electron')
const launcher = path.join(dir, 'orca-dev')
// Each fake prints who ran and the env the fast client needs.
writeFileSync(electron, '#!/bin/sh\necho "full $*"\n')
writeFileSync(launcher, buildUnixCliLauncher(electron, path.join(cliDir, 'index.js'), dir))
chmodSync(electron, 0o755)
chmodSync(launcher, 0o755)

function run(...argv: string[]): string {
  return spawnSync(launcher, argv, { encoding: 'utf8' }).stdout.trim()
}

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe.skipIf(process.platform === 'win32')('dev launcher and orca-fast', () => {
  it('uses the full CLI while orca-fast is not built', () => {
    expect(run('click', '--selector', '#b')).toBe(
      `full ${path.join(cliDir, 'index.js')} click --selector #b`
    )
  })

  it('sends browser commands to orca-fast and the rest to the full CLI', () => {
    const fast = path.join(cliDir, 'orca-fast')
    writeFileSync(
      fast,
      '#!/bin/sh\necho "fast $* via $ORCA_FULL_CLI_RUNTIME $ORCA_FULL_CLI_ENTRY"\n'
    )
    chmodSync(fast, 0o755)
    expect(run('click', '--selector', '#b')).toBe(
      `fast click --selector #b via ${electron} ${path.join(cliDir, 'index.js')}`
    )
    expect(run('tab', 'list')).toMatch(/^fast tab list/)
    expect(run('status', '--json')).toBe(`full ${path.join(cliDir, 'index.js')} status --json`)
    expect(run()).toBe(`full ${path.join(cliDir, 'index.js')}`)
  })

  it('uses the full CLI when orca-fast is older than it', () => {
    const entry = path.join(cliDir, 'index.js')
    writeFileSync(entry, '')
    // A CLI rebuilt after the client: the client would run older code.
    utimesSync(path.join(cliDir, 'orca-fast'), new Date(1_000_000), new Date(1_000_000))
    expect(run('click', '--selector', '#b')).toBe(`full ${entry} click --selector #b`)
  })
})
