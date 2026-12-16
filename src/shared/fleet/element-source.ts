// Forca fork (LOCAL-267): Option+click an element on a local page to open the file that made it,
// at the right line, in Forca's editor. Types, channels and the pure path rules live here.

export const FLEET_ELEMENT_SOURCE_CHANNELS = {
  /** main → renderer: the person Option+clicked an element on a local page. */
  picked: 'fleet:elementSource:picked',
  /** renderer → main: find the real file a page's source path points at. */
  resolve: 'fleet:elementSource:resolve'
} as const

/** Where the page says an element came from, as the page wrote it. */
export type FleetElementSourceLocation = {
  /** A path or URL: `src/App.svelte`, `/src/App.tsx`, `/@fs/…`, `webpack://…`. */
  file: string
  /** 1-based. */
  line: number
  /** 1-based. */
  column: number
}

/** What the page told about the clicked element. */
export type FleetElementSourcePick = {
  source: FleetElementSourceLocation | null
  /** The nearest named component (React, Vue or Svelte), or null. */
  component: string | null
  tagName: string
  /** The start of the element's visible text. */
  text: string
}

export type FleetElementSourcePickedEvent = {
  browserPageId: string
  url: string
  pick: FleetElementSourcePick
}

export type FleetElementSourceApi = {
  /** The absolute path of the real file inside `worktreePath`, or null when none matches. */
  resolve: (worktreePath: string, file: string) => Promise<string | null>
  onPicked: (listener: (event: FleetElementSourcePickedEvent) => void) => () => void
}

/** The line the in-page click watcher logs (at debug level) for each Option+click. */
export const ELEMENT_SOURCE_PICK_MARK = '[forca] element source pick'
/** The attribute the watcher puts on the clicked element until main has read it. */
export const ELEMENT_SOURCE_PICK_ATTRIBUTE = 'data-forca-source-pick'

const MAX_SOURCE_PATH_CHARS = 1_000

/**
 * Takes the bundler and server prefixes off a page's source path, leaving forward slashes and no
 * query or hash. Vite serves `/src/App.tsx` relative to its root and files outside it as
 * `/@fs/<absolute path>`; webpack and turbopack write `webpack://<name>/./src/…` and
 * `turbopack:///[project]/src/…`.
 */
export function cleanSourcePath(raw: string): string | null {
  let file = raw.trim().slice(0, MAX_SOURCE_PATH_CHARS)
  if (!file || file.includes('\0')) {
    return null
  }
  file = file
    .replace(/[?#].*$/, '')
    .replace(/\\/g, '/')
    .replace(/^file:\/\//i, '')
    .replace(/^webpack-internal:\/\/\/(?:\([^)]*\)\/)?/, '')
    .replace(/^webpack:\/\/[^/]*\//, '')
    .replace(/^turbopack:\/\/\/(?:\[project\]\/)?/, '')
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/@fs(?=\/)/, '')
    .replace(/^\/([A-Za-z]:\/)/, '$1')
    .replace(/^(?:\.\/)+/, '')
  try {
    file = decodeURI(file)
  } catch {
    // Not percent-encoded: keep it as it is.
  }
  return file.replace(/\/+$/, '') || null
}

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', 'target'])

/** Folder names worth looking inside for an app's own root (`apps/web`, `packages/ui`). */
export function isSourceRootDir(name: string): boolean {
  return !name.startsWith('.') && !SKIP_DIRS.has(name)
}

/**
 * Files to try for a cleaned source path, best first, all inside `worktreePath`. `appRoots` are
 * folders one or two levels down (`web`, `apps/web`) that may be the dev server's own root.
 */
export function sourceFileCandidates(
  file: string,
  worktreePath: string,
  appRoots: readonly string[]
): string[] {
  const root = worktreePath.replace(/\\/g, '/').replace(/\/+$/, '')
  const rooted = file.startsWith('/') || /^[A-Za-z]:\//.test(file)
  const segments = file
    .replace(/^[A-Za-z]:\//, '')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.')
  if (segments.length === 0 || segments.includes('..')) {
    return []
  }
  if (rooted && file.startsWith(`${root}/`)) {
    return [file]
  }
  const relative = segments.join('/')
  const candidates = [`${root}/${relative}`, ...appRoots.map((dir) => `${root}/${dir}/${relative}`)]
  // A path on disk from another checkout of the same repo: try its tail, longest first.
  if (rooted) {
    for (let start = 1; start < segments.length; start++) {
      candidates.push(`${root}/${segments.slice(start).join('/')}`)
    }
  }
  return [...new Set(candidates)]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function shortText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function positive(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1
}

/** Checks what the page's own world returned; the page could have changed any of it. */
export function parseElementSourcePick(value: unknown): FleetElementSourcePick | null {
  if (!isRecord(value)) {
    return null
  }
  const source = isRecord(value.source) ? value.source : null
  const file = shortText(source?.file, MAX_SOURCE_PATH_CHARS)
  const component = shortText(value.component, 200)
  return {
    source: file ? { file, line: positive(source?.line), column: positive(source?.column) } : null,
    component: component || null,
    tagName: shortText(value.tagName, 50),
    text: shortText(value.text, 120)
  }
}
