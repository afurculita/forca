#!/usr/bin/env node
// Forca fork: keeps the build that `fleet/live.sh --build` runs current.
//
//   node fleet/live-build/builder.mjs --once    a clean build of main, preload and screen code
//   node fleet/live-build/builder.mjs --watch   rebuild the parts whose code changed, on save
//
// The app runs from its own folder (FORCA_LIVE_BUILD_DIR, default out/.fleet-live/app), so test
// builds into out/ never touch it. That folder mirrors the repo: links to every top-level entry,
// and an out/ of its own holding this build plus links to the rest of out/ (native code, CLI, web
// client). The app's base folder is that mirror, so code that finds files from it (child
// processes, workers, native helpers) gets this build too. Each build goes to a side folder first and is copied in only
// when it succeeds; a broken build leaves the app as it was. Old files stay for an hour, so a
// window still on the old build can load its lazy parts until it reloads. `stamp.json` is written
// last; the app watches it and offers "Update ready" (src/main/fleet/live-build).
// The `orca` CLI (out/cli, a short-lived process) is rebuilt in place too, when its code changes.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  watch,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { appendBuildOldSpaceOption } from '../../config/scripts/tool-invocation/node-old-space-limit.mjs'
import { withRolldownThreadLimit } from '../../config/scripts/tool-invocation/rolldown-thread-limit.mjs'

const repoRoot = path.resolve(import.meta.dirname, '../..')
const liveDir = process.env.FORCA_LIVE_BUILD_DIR ?? path.join(repoRoot, 'out/.fleet-live/app')
// Same depth as the live out/ (X/staging/out beside X/app/out): the build writes some file paths
// (tray icons, resources) relative to where it was built.
const stagingDir = path.join(path.dirname(liveDir), 'staging', 'out')
const appOut = path.join(liveDir, 'out')
const stampFile = path.join(liveDir, 'stamp.json')
const TARGETS = ['main', 'preload', 'renderer']
const QUIET_MS = 2_000
const KEEP_OLD_FILES_MS = 60 * 60 * 1000

const require = createRequire(import.meta.url)
const cli = path.join(
  path.dirname(require.resolve('electron-vite/package.json')),
  'bin',
  'electron-vite.js'
)
const targetConfig = path.join(repoRoot, 'config/electron-vite-target.config.cts')

function log(message) {
  console.error(`fleet live-build: ${message}`)
}

function buildTarget(target) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [cli, 'build', '--config', targetConfig, '--ignoreConfigWarning', '--outDir', stagingDir],
      {
        cwd: repoRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...withRolldownThreadLimit(process.env),
          NODE_OPTIONS: appendBuildOldSpaceOption(process.env.NODE_OPTIONS),
          ORCA_ELECTRON_VITE_TARGET: target
        }
      }
    )
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', (error) => resolve({ ok: false, output: String(error) }))
    child.on('exit', (code) => resolve({ ok: code === 0, output }))
  })
}

function runNode(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      cwd: repoRoot,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', (error) => resolve({ ok: false, output: String(error) }))
    child.on('exit', (code) => resolve({ ok: code === 0, output }))
  })
}

/** Rebuilds out/cli, as `pnpm build:cli` does without installing a command on PATH. */
async function buildCli() {
  const started = Date.now()
  const built = await runNode(['config/scripts/cli-build/build-cli.mjs'])
  const result = built.ok
    ? await runNode([
        'config/scripts/cli-build/verify-cli-bin.mjs',
        '--fix-executable',
        '--fix-package-json'
      ])
    : built
  if (!result.ok) {
    log('the CLI build failed; `orca` keeps its current build.')
    console.error(result.output.split('\n').slice(-40).join('\n'))
    return false
  }
  // The fast browser client is optional: a failed build only removes it.
  const fast = await runNode(['config/scripts/cli-build/build-fast-browser.mjs'])
  log(fast.output.trim().split('\n').at(-1) ?? '')
  log(`built the CLI in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  return true
}

function readStamp() {
  try {
    return JSON.parse(readFileSync(stampFile, 'utf8'))
  } catch {
    return null
  }
}

function writeStamp(targets) {
  const previous = readStamp() ?? {}
  const stamp = { ...previous, builtAt: Date.now() }
  for (const target of TARGETS) {
    if (targets.includes(target) || !stamp[target]) {
      stamp[target] = randomUUID()
    }
  }
  // Rename over the old file, so the app never reads half a stamp.
  const temp = `${stampFile}.tmp`
  writeFileSync(temp, JSON.stringify(stamp))
  renameSync(temp, stampFile)
}

/** Files under `dir`, relative to it. */
function listFiles(dir, prefix = '') {
  if (!existsSync(dir)) {
    return []
  }
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(path.join(dir, entry.name), path.join(prefix, entry.name))
      : [path.join(prefix, entry.name)]
  )
}

/** Copies a new build of one part in, and drops old files no build has used for an hour. */
function install(target) {
  const from = path.join(stagingDir, target)
  const to = path.join(appOut, target)
  const fresh = new Set(listFiles(from))
  cpSync(from, to, { recursive: true, force: true })
  const cutoff = Date.now() - KEEP_OLD_FILES_MS
  for (const file of listFiles(to)) {
    const full = path.join(to, file)
    if (!fresh.has(file) && statSync(full).mtimeMs < cutoff) {
      rmSync(full, { force: true })
    }
  }
}

/** Links the repo's top-level entries and the rest of out/ into the live folder. */
function mirrorRepo() {
  for (const entry of readdirSync(repoRoot)) {
    if (entry !== 'out' && entry !== '.git' && entry !== 'package.json') {
      symlinkSync(path.join(repoRoot, entry), path.join(liveDir, entry))
    }
  }
  copyFileSync(path.join(repoRoot, 'package.json'), path.join(liveDir, 'package.json'))
  for (const entry of readdirSync(path.join(repoRoot, 'out'))) {
    if (!TARGETS.includes(entry) && !entry.startsWith('.')) {
      symlinkSync(path.join(repoRoot, 'out', entry), path.join(appOut, entry))
    }
  }
}

async function build(targets, { clean }) {
  const started = Date.now()
  rmSync(stagingDir, { recursive: true, force: true })
  const results = await Promise.all(
    targets.map(async (target) => [target, await buildTarget(target)])
  )
  const failed = results.filter(([, result]) => !result.ok)
  if (failed.length > 0) {
    for (const [target, result] of failed) {
      log(`the ${target} build failed; the app keeps its current build.`)
      console.error(result.output.split('\n').slice(-40).join('\n'))
    }
    return false
  }
  if (clean) {
    rmSync(liveDir, { recursive: true, force: true })
    mkdirSync(liveDir, { recursive: true })
    renameSync(stagingDir, appOut)
    mirrorRepo()
  } else {
    for (const target of targets) {
      install(target)
    }
    rmSync(stagingDir, { recursive: true, force: true })
  }
  writeStamp(targets)
  log(`built ${targets.join(', ')} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  return true
}

/** Whether a changed file under src/ feeds the CLI. */
function feedsCli(file) {
  const normal = file.split(path.sep).join('/')
  return (
    (normal.startsWith('cli/') || normal.startsWith('shared/')) &&
    !/\.(test|spec)\.[cm]?[jt]sx?$/.test(normal) &&
    !normal.endsWith('.md')
  )
}

/** Which parts of the build a changed file under src/ feeds. */
function targetsFor(file) {
  const normal = file.split(path.sep).join('/')
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(normal) || normal.includes('__tests__/')) {
    return []
  }
  if (normal.endsWith('.md')) {
    return []
  }
  if (normal.startsWith('renderer/')) {
    return ['renderer']
  }
  if (normal.startsWith('preload/')) {
    return ['preload']
  }
  if (normal.startsWith('main/')) {
    return ['main']
  }
  if (normal.startsWith('cli/')) {
    return []
  }
  return TARGETS
}

function watchAndBuild() {
  const pending = new Set()
  let cliPending = false
  let timer = null
  let building = false
  const run = async () => {
    if (building || (pending.size === 0 && !cliPending)) {
      return
    }
    building = true
    const targets = TARGETS.filter((target) => pending.has(target))
    const cli = cliPending
    pending.clear()
    cliPending = false
    if (targets.length > 0) {
      await build(targets, { clean: false })
    }
    if (cli) {
      await buildCli()
    }
    building = false
    // Saves during the build start one more.
    if (pending.size > 0 || cliPending) {
      schedule()
    }
  }
  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(run, QUIET_MS)
  }
  watch(path.join(repoRoot, 'src'), { recursive: true }, (_event, file) => {
    if (!file) {
      return
    }
    for (const target of targetsFor(file)) {
      pending.add(target)
    }
    cliPending ||= feedsCli(file)
    if (pending.size > 0 || cliPending) {
      schedule()
    }
  })
  log(`watching src/ for changes; the app runs from ${path.relative(repoRoot, liveDir)}`)
}

const mode = process.argv[2]
if (mode === '--once') {
  const ok = (await build(TARGETS, { clean: true })) && (await buildCli())
  if (ok) {
    // The unpackaged app needs this helper next to its native code, as `pnpm build` makes it.
    const { ensureUnpackagedProviderExec } =
      await import('../../config/scripts/native-build/posix/unpackaged-provider-exec.mjs')
    if (process.platform !== 'win32') {
      ensureUnpackagedProviderExec()
    }
  }
  process.exit(ok ? 0 : 1)
} else if (mode === '--watch') {
  watchAndBuild()
} else {
  log('use --once or --watch')
  process.exit(2)
}
