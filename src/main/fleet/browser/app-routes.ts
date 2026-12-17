import { readdir, readFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { webContents } from 'electron'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import {
  appRouteSources,
  routeForFile,
  sortRoutes,
  type AppRouteSource,
  type FleetAppRoute,
  type FleetAppRoutes
} from '../../../shared/fleet/app-routes'

// Forca fork (LOCAL-269): reads an app's route folders for the dev badge's "Go to route" menu, and
// the tab's own history. Only file names are read, never file contents, and the walk is capped so
// a huge folder answers fast.

const MAX_DEPTH = 12
const MAX_FILES = 5_000
const MAX_ROUTES = 300
const MAX_TAB_HISTORY = 50
const MAX_PACKAGE_JSON_BYTES = 512 * 1024
const SKIP_DIRS = new Set(['node_modules'])

async function readPackageJson(folder: string): Promise<string | null> {
  try {
    const text = await readFile(join(folder, 'package.json'), 'utf8')
    return text.length > MAX_PACKAGE_JSON_BYTES ? null : text
  } catch {
    return null
  }
}

/** Every file under `dir`, relative to it with `/` separators, up to the caps. */
async function listFiles(dir: string, budget: { files: number }): Promise<string[]> {
  const found: string[] = []
  const walk = async (relative: string, depth: number): Promise<void> => {
    if (depth > MAX_DEPTH || budget.files <= 0) {
      return
    }
    const entries = await readdir(join(dir, relative), { withFileTypes: true }).catch(() => [])
    for (const entry of entries) {
      if (budget.files <= 0) {
        return
      }
      const child = relative ? `${relative}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && !SKIP_DIRS.has(entry.name)) {
          await walk(child, depth + 1)
        }
      } else if (entry.isFile()) {
        budget.files -= 1
        found.push(child)
      }
    }
  }
  await walk('', 0)
  return found
}

async function routesIn(
  folder: string,
  source: AppRouteSource,
  budget: { files: number }
): Promise<FleetAppRoute[]> {
  const files = await listFiles(join(folder, source.dir), budget)
  const routes: FleetAppRoute[] = []
  for (const file of files) {
    const segments = routeForFile(source, file)
    if (segments) {
      routes.push({ segments, file: `${source.dir}/${file}` })
    }
  }
  return routes
}

/** The page's own back/forward list, oldest first. */
function tabHistory(browserPageId: string | null): FleetAppRoutes['tabHistory'] {
  const id = browserPageId ? browserManager.getGuestWebContentsId(browserPageId) : null
  const guest = id === null ? undefined : webContents.fromId(id)
  if (!guest || guest.isDestroyed()) {
    return []
  }
  return guest.navigationHistory
    .getAllEntries()
    .slice(-MAX_TAB_HISTORY)
    .map((entry) => ({ url: entry.url, title: entry.title }))
}

export async function readAppRoutes(
  folder: string | null,
  browserPageId: string | null
): Promise<FleetAppRoutes> {
  const history = tabHistory(browserPageId)
  if (!folder || !isAbsolute(folder)) {
    return { framework: null, routes: [], tabHistory: history }
  }
  const { framework, sources } = appRouteSources(await readPackageJson(folder))
  const budget = { files: MAX_FILES }
  const routes: FleetAppRoute[] = []
  for (const source of sources) {
    routes.push(...(await routesIn(folder, source, budget)))
  }
  return { framework, routes: sortRoutes(routes).slice(0, MAX_ROUTES), tabHistory: history }
}
