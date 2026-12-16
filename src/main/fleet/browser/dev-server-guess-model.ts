import type { FleetDevServerGuess } from '../../../shared/fleet/dev-server'

// Forca fork (LOCAL-261): which command starts a workspace's dev server, guessed from its project
// files. Pure, so tests need no file system.

type PackageManager = 'pnpm' | 'yarn' | 'bun' | 'npm'

/** Lockfiles in the order upstream's setup-script suggestion checks them. */
export const LOCKFILES: readonly [string, PackageManager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm']
]

/** Other project files the guess looks at. */
export const PROJECT_FILES: readonly string[] = ['manage.py', 'bin/rails']

const SCRIPT_NAMES: readonly string[] = ['dev', 'start', 'serve', 'develop']

// First match wins. The port is the tool's own default when the script names none.
const TOOL_PORTS: readonly [RegExp, string, number][] = [
  [/\bnext\s+(?:dev|start)\b|\bnext\b\s*$/, 'next', 3000],
  [/\bastro\b/, 'astro', 4321],
  [/\bnuxi?\b/, 'nuxt', 3000],
  [/\bremix\s+dev\b/, 'remix', 3000],
  [/\bstorybook\b/, 'storybook', 6006],
  [/\bdocusaurus\b/, 'docusaurus', 3000],
  [/\bgatsby\b/, 'gatsby', 8000],
  [/\breact-scripts\s+start\b/, 'react-scripts', 3000],
  [/\bng\s+serve\b/, 'angular', 4200],
  [/\bwrangler\b/, 'wrangler', 8787],
  [/\bexpo\b/, 'expo', 8081],
  [/\bparcel\b/, 'parcel', 1234],
  [/\bwebpack(?:-dev-server|\s+serve)\b/, 'webpack', 8080],
  [/\beleventy\b/, 'eleventy', 8080],
  [/\bvite\b/, 'vite', 5173]
]

function packageManagerOf(field: unknown, lockfiles: ReadonlySet<string>): PackageManager | null {
  if (typeof field === 'string') {
    const name = field.trim().toLowerCase().split('@')[0]
    if (name === 'pnpm' || name === 'yarn' || name === 'bun' || name === 'npm') {
      return name
    }
  }
  const found = new Set(LOCKFILES.filter(([file]) => lockfiles.has(file)).map(([, pm]) => pm))
  if (found.size > 1) {
    // Two package managers' lockfiles: running the wrong one would install a second tree.
    return null
  }
  return [...found][0] ?? 'npm'
}

function runScript(manager: PackageManager, script: string): string {
  if (manager === 'npm') {
    return script === 'start' ? 'npm start' : `npm run ${script}`
  }
  if (manager === 'bun') {
    return `bun run ${script}`
  }
  return `${manager} ${script}`
}

/** A port the script sets itself: `--port 3001`, `-p 3001`, `PORT=3001`. */
export function explicitPort(script: string): number | null {
  const match = /(?:--port[=\s]+|\s-p\s+|\bPORT=)(\d{2,5})\b/.exec(script)
  const port = Number(match?.[1])
  return Number.isInteger(port) && port > 0 && port <= 65_535 ? port : null
}

function scriptsOf(packageJson: unknown): Record<string, string> {
  if (typeof packageJson !== 'object' || packageJson === null || !('scripts' in packageJson)) {
    return {}
  }
  const scripts = packageJson.scripts
  if (typeof scripts !== 'object' || scripts === null) {
    return {}
  }
  return Object.fromEntries(
    Object.entries(scripts).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  )
}

function packageManagerField(packageJson: unknown): unknown {
  return typeof packageJson === 'object' && packageJson !== null && 'packageManager' in packageJson
    ? packageJson.packageManager
    : undefined
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * The dev server command for a project, or null. `package.json` scripts first (`dev`, `start`,
 * `serve`, `develop`) run with the project's package manager; then Django and Rails.
 */
export function guessDevServer(input: {
  packageJson: string | null
  files: ReadonlySet<string>
}): FleetDevServerGuess | null {
  const packageJson = input.packageJson === null ? null : parseJson(input.packageJson)
  if (packageJson !== null) {
    const scripts = scriptsOf(packageJson)
    const name = SCRIPT_NAMES.find((entry) => scripts[entry]?.trim())
    const manager = packageManagerOf(packageManagerField(packageJson), input.files)
    if (name && manager) {
      const script = scripts[name]
      const tool = TOOL_PORTS.find(([pattern]) => pattern.test(script))
      return {
        command: runScript(manager, name),
        kind: tool?.[1] ?? null,
        port: explicitPort(script) ?? tool?.[2] ?? null,
        file: 'package.json'
      }
    }
  }
  if (input.files.has('manage.py')) {
    return { command: 'python3 manage.py runserver', kind: 'django', port: 8000, file: 'manage.py' }
  }
  if (input.files.has('bin/rails')) {
    return { command: 'bin/rails server', kind: 'rails', port: 3000, file: 'bin/rails' }
  }
  return null
}
