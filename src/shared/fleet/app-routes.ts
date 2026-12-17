// Forca fork (LOCAL-269): the routes of the app behind a local page, read from the file names of
// its framework's route folders, for the dev badge's "Go to route" menu.

export const FLEET_APP_ROUTES_CHANNEL = 'fleet:devServer:appRoutes'

export type AppRouteSegment =
  | { kind: 'static'; text: string }
  | { kind: 'param'; name: string; catchAll: boolean; optional: boolean }

export type FleetAppRoute = {
  segments: AppRouteSegment[]
  /** The file that defines it, relative to the app's folder. */
  file: string
}

export type AppRouteFramework = 'next' | 'remix' | 'sveltekit' | 'nuxt' | 'astro'

export type FleetAppRoutes = {
  /** Null when no known framework was found in the folder's package.json. */
  framework: AppRouteFramework | null
  routes: FleetAppRoute[]
  /** The pages this tab went to, oldest first, from its own back/forward history. */
  tabHistory: { url: string; title: string }[]
}

/** A route folder to read, relative to the app's folder, and how its file names map to routes. */
export type AppRouteSource = {
  dir: string
  style: 'next-app' | 'pages' | 'sveltekit' | 'remix'
  /** File endings that make a page in a `pages` folder. */
  extensions?: readonly string[]
}

const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx|md)$/
const SCRIPT_EXTENSIONS = ['tsx', 'ts', 'jsx', 'js', 'mdx', 'md']

/** Which folders to read for the frameworks the app's package.json depends on. */
export function appRouteSources(packageJson: string | null): {
  framework: AppRouteFramework | null
  sources: AppRouteSource[]
} {
  let deps: Record<string, unknown> = {}
  try {
    const parsed: unknown = packageJson ? JSON.parse(packageJson) : null
    if (parsed && typeof parsed === 'object') {
      const pick = (key: string): Record<string, unknown> => {
        const value: unknown = Reflect.get(parsed, key)
        return value && typeof value === 'object' ? { ...value } : {}
      }
      deps = { ...pick('dependencies'), ...pick('devDependencies') }
    }
  } catch {
    // Not JSON: no framework.
  }
  const has = (name: string): boolean => name in deps
  if (has('next')) {
    return {
      framework: 'next',
      sources: [
        { dir: 'app', style: 'next-app' },
        { dir: 'src/app', style: 'next-app' },
        { dir: 'pages', style: 'pages', extensions: SCRIPT_EXTENSIONS },
        { dir: 'src/pages', style: 'pages', extensions: SCRIPT_EXTENSIONS }
      ]
    }
  }
  if (has('@sveltejs/kit')) {
    return { framework: 'sveltekit', sources: [{ dir: 'src/routes', style: 'sveltekit' }] }
  }
  if (has('nuxt')) {
    return {
      framework: 'nuxt',
      sources: [
        { dir: 'pages', style: 'pages', extensions: ['vue'] },
        { dir: 'app/pages', style: 'pages', extensions: ['vue'] }
      ]
    }
  }
  if (has('astro')) {
    return {
      framework: 'astro',
      sources: [{ dir: 'src/pages', style: 'pages', extensions: ['astro', 'md', 'mdx', 'html'] }]
    }
  }
  if (has('@remix-run/react') || has('@remix-run/dev') || has('@react-router/dev')) {
    return { framework: 'remix', sources: [{ dir: 'app/routes', style: 'remix' }] }
  }
  return { framework: null, sources: [] }
}

/** `[id]`, `[...slug]`, `[[...slug]]`, `[id=integer]` (SvelteKit matcher), or null. */
function bracketParam(part: string): AppRouteSegment | null {
  const match = /^(\[)?\[(\.\.\.)?([^\]=]+)(?:=[^\]]+)?\](\])?$/.exec(part)
  if (!match || Boolean(match[1]) !== Boolean(match[4])) {
    return null
  }
  return {
    kind: 'param',
    name: match[3] ?? '',
    catchAll: Boolean(match[2]),
    optional: Boolean(match[1])
  }
}

/**
 * Folder names as route segments for folder-based routers (Next's `app`, SvelteKit). Groups
 * `(name)` leave no segment; private `_x`, parallel `@slot` and intercepting `(.)x` folders are
 * no routes of their own, so the whole path is skipped.
 */
function folderSegments(parts: readonly string[]): AppRouteSegment[] | null {
  const segments: AppRouteSegment[] = []
  for (const part of parts) {
    if (/^\([^()]*\)$/.test(part)) {
      continue
    }
    if (part.startsWith('_') || part.startsWith('@') || part.startsWith('(')) {
      return null
    }
    segments.push(bracketParam(part) ?? { kind: 'static', text: part })
  }
  return segments
}

/** The route a file defines, or null when the file is no page. `file` uses `/` separators. */
export function routeForFile(source: AppRouteSource, file: string): AppRouteSegment[] | null {
  const parts = file.split('/')
  const name = parts.pop() ?? ''
  if (source.style === 'next-app') {
    return PAGE_FILE.test(name) ? folderSegments(parts) : null
  }
  if (source.style === 'sveltekit') {
    return name === '+page.svelte' ? folderSegments(parts) : null
  }
  if (source.style === 'pages') {
    return pagesRoute(source, parts, name)
  }
  return remixRoute(parts, name)
}

function pagesRoute(
  source: AppRouteSource,
  parts: readonly string[],
  name: string
): AppRouteSegment[] | null {
  const dot = name.lastIndexOf('.')
  const extension = dot === -1 ? '' : name.slice(dot + 1)
  if (!source.extensions?.includes(extension)) {
    return null
  }
  const all = [...parts, name.slice(0, dot)]
  // Next's `_app`, `_document`, its API routes, and Astro's `_` files are no pages.
  if (
    all.some((part) => part.startsWith('_')) ||
    (source.extensions === SCRIPT_EXTENSIONS && all[0] === 'api')
  ) {
    return null
  }
  if (all.at(-1) === 'index') {
    all.pop()
  }
  return all.map((part) => bracketParam(part) ?? { kind: 'static', text: part })
}

/** Remix and React Router file routes: `posts.$id.tsx`, `posts._index.tsx`, `_auth.login/route.tsx`. */
function remixRoute(parts: readonly string[], name: string): AppRouteSegment[] | null {
  const dot = name.lastIndexOf('.')
  const base = dot === -1 ? name : name.slice(0, dot)
  if (!SCRIPT_EXTENSIONS.includes(dot === -1 ? '' : name.slice(dot + 1))) {
    return null
  }
  const path = base === 'route' ? parts : [...parts, base]
  if (path.length === 0) {
    return null
  }
  const segments: AppRouteSegment[] = []
  for (const piece of path.flatMap((part) => part.split(/\.(?![^[]*\])/))) {
    if (piece === '_index' || piece === 'index' || piece.startsWith('_') || piece === '') {
      continue
    }
    const text = piece.endsWith('_') ? piece.slice(0, -1) : piece
    const optional = /^\(\$?([^)]*)\)$/.exec(text)
    if (text === '$') {
      segments.push({ kind: 'param', name: 'splat', catchAll: true, optional: false })
    } else if (optional && text.startsWith('($')) {
      segments.push({ kind: 'param', name: optional[1] ?? '', catchAll: false, optional: true })
    } else if (text.startsWith('$')) {
      segments.push({ kind: 'param', name: text.slice(1), catchAll: false, optional: false })
    } else {
      segments.push({ kind: 'static', text: text.replace(/[[\]]/g, '') })
    }
  }
  return segments
}

/** `/posts/[id]`, `/docs/[...slug]`, `/[[lang]]`. */
export function routeTemplate(segments: readonly AppRouteSegment[]): string {
  const parts = segments.map((segment) => {
    if (segment.kind === 'static') {
      return segment.text
    }
    const inner = `${segment.catchAll ? '...' : ''}${segment.name}`
    return segment.optional ? `[[${inner}]]` : `[${inner}]`
  })
  return `/${parts.join('/')}`
}

export function isDynamicRoute(segments: readonly AppRouteSegment[]): boolean {
  return segments.some((segment) => segment.kind === 'param')
}

/**
 * The path for a route with its values filled in, or null when a required value is empty. A
 * catch-all value may hold `/`; each part is encoded on its own.
 */
export function fillRoute(
  segments: readonly AppRouteSegment[],
  values: Readonly<Record<string, string>>
): string | null {
  const parts: string[] = []
  for (const segment of segments) {
    if (segment.kind === 'static') {
      parts.push(segment.text)
      continue
    }
    const value = (values[segment.name] ?? '').trim()
    if (!value) {
      if (!segment.optional) {
        return null
      }
      continue
    }
    const pieces = segment.catchAll ? value.split('/').filter(Boolean) : [value]
    parts.push(...pieces.map(encodeURIComponent))
  }
  return `/${parts.join('/')}`
}

/** Routes in a stable order with one entry per path: plain pages first, then those with values. */
export function sortRoutes(routes: readonly FleetAppRoute[]): FleetAppRoute[] {
  const byTemplate = new Map<string, FleetAppRoute>()
  for (const route of routes) {
    const key = routeTemplate(route.segments)
    if (!byTemplate.has(key)) {
      byTemplate.set(key, route)
    }
  }
  return [...byTemplate.values()].sort((a, b) => {
    const dynamic = Number(isDynamicRoute(a.segments)) - Number(isDynamicRoute(b.segments))
    return dynamic || routeTemplate(a.segments).localeCompare(routeTemplate(b.segments))
  })
}
