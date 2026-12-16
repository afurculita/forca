// Forca fork: a Dock tile kept for the dev app opens the dev bundle with no app path, and Electron
// then shows its own welcome window instead of Forca. Electron runs Resources/app before its
// built-in default_app.asar, so a small starter app goes there:
// - Opened with no arguments (the Dock, Finder, a link while Forca is closed): it runs
//   fleet/live-open.sh, which starts the login item (fleet/live-install.sh), then quits. When the
//   script fails (no login item for this checkout), it falls back to Electron's default app.
// - Any other launch (pnpm dev, fleet/live.sh): it hands over to Electron's default app at once,
//   so dev runs behave as before.
// The files are the same on every branch of one checkout, so the signature stays stable.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

function starterFiles(repoRoot) {
  const openScript = path.join(repoRoot, 'fleet', 'live-open.sh')
  const main = `// Made by config/scripts/development/electron-bundle-cache/fleet-dev-bundle-dock-open.mjs.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { app } from 'electron/main'

const openScript = ${JSON.stringify(openScript)}
// Why: only a launch with no arguments is a Dock click. Anything else (an app path, --version,
// --require) keeps Electron's default handling.
const bare = process.argv.slice(1).every((arg) => arg.startsWith('-psn_'))
let started = false
if (bare && existsSync(openScript)) {
  const result = spawnSync('/bin/bash', [openScript], { stdio: 'ignore', timeout: 30_000 })
  started = result.status === 0
}
if (started) {
  app.exit(0)
} else {
  await import(pathToFileURL(path.join(process.resourcesPath, 'default_app.asar', 'main.js')).href)
}
`
  // Why: the same name and fields as default_app.asar's package.json, so Electron sets up the
  // same app name and version before the default app takes over.
  const packageJson = `${JSON.stringify({ name: 'electron', productName: 'Electron', main: 'main.js', type: 'module' }, null, 2)}\n`
  return { 'main.js': main, 'package.json': packageJson }
}

/** A short hash of the starter files, so a changed starter rebuilds the dev bundle. */
export function fleetDockOpenHash(repoRoot) {
  const hash = createHash('sha1')
  for (const [name, text] of Object.entries(starterFiles(repoRoot))) {
    hash.update(`${name}\0${text}\0`)
  }
  return hash.digest('hex').slice(0, 12)
}

/** Writes the starter app into the dev app bundle. Call before signing. */
export function applyFleetDockOpen(repoRoot, appPath) {
  const dir = path.join(appPath, 'Contents', 'Resources', 'app')
  mkdirSync(dir, { recursive: true })
  for (const [name, text] of Object.entries(starterFiles(repoRoot))) {
    writeFileSync(path.join(dir, name), text, 'utf8')
  }
}
