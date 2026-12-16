// Forca fork: builds out/cli/orca-fast, the precompiled client for browser commands
// (src/cli/fleet/fast-browser.ts). Bun compiles it to bytecode, so it starts in about 20 ms.
// Without Bun, or if the build fails, it removes the old binary: the launcher then uses the full
// CLI, and a stale client never runs older code than the CLI next to it.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const outfile = path.resolve(root, process.argv[2] || 'out', 'cli', 'orca-fast')
const staging = `${outfile}.building`

rmSync(staging, { force: true })
// Bun leaves an 88 MB temp file in its working folder, so it works in a folder of its own.
const work = mkdtempSync(path.join(tmpdir(), 'orca-fast-'))
const built = spawnSync(
  'bun',
  [
    'build',
    '--compile',
    '--bytecode',
    '--minify',
    '--target=bun',
    path.join(root, 'src/cli/fleet/fast-browser.ts'),
    '--outfile',
    staging
  ],
  { cwd: work, encoding: 'utf8' }
)
rmSync(work, { recursive: true, force: true })
if (built.error || built.status !== 0) {
  rmSync(outfile, { force: true })
  rmSync(staging, { force: true })
  const reason = built.error ? String(built.error.message) : built.stderr.trim().split('\n').at(-1)
  console.error(`orca-fast not built (${reason}); browser commands use the full CLI.`)
} else {
  // A rename swaps the file in one step, so a command starting now never runs half a binary.
  renameSync(staging, outfile)
  console.error('built out/cli/orca-fast')
}
