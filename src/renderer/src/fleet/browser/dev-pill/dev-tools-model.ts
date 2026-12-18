// Forca fork (fleet/plans/dev-pill.md, step 3): the dev tools the pill's hover row can pin, and
// the rules for the pin list. No React or store here, so the rules are easy to test.
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'

/** Restart (in the panel's header) and every tile in the panel, in panel order. */
export const DEV_TOOL_IDS = [
  'restart',
  'log',
  'sizes',
  'routes',
  'requests',
  'fakes',
  'api',
  'states',
  'two-users',
  'reset',
  'lighthouse',
  'headers',
  'phone',
  'public',
  'open-in',
  'copy',
  'stable'
] as const

export type DevToolId = (typeof DEV_TOOL_IDS)[number]

export const MAX_PINS = 4

export const DEFAULT_PINS: readonly DevToolId[] = ['restart', 'log', 'sizes', 'phone']

export function isDevToolId(value: unknown): value is DevToolId {
  return DEV_TOOL_IDS.some((id) => id === value)
}

/** What the page offers. A tool shows only where it works. */
export type DevToolFacts = {
  /** The page has a web address (http or https). */
  web: boolean
  /** A local server answers the page. */
  server: boolean
  /** That server runs in a Forca terminal, so it can be restarted. */
  restart: boolean
  /** That server was started from a workspace, so it has a stable address. */
  workspace: boolean
}

export function devToolFacts(page: {
  url: string
  port: WorkspacePort | null
  restartPtyId: string | null
}): DevToolFacts {
  const { port } = page
  return {
    web: /^https?:/i.test(page.url),
    server: port !== null,
    restart: port !== null && Boolean(port.pid) && page.restartPtyId !== null,
    workspace: port?.kind === 'workspace'
  }
}

const NEEDS: Record<DevToolId, keyof DevToolFacts> = {
  restart: 'restart',
  log: 'server',
  sizes: 'web',
  routes: 'server',
  requests: 'web',
  fakes: 'web',
  api: 'web',
  states: 'server',
  'two-users': 'server',
  reset: 'server',
  lighthouse: 'server',
  headers: 'web',
  phone: 'server',
  public: 'server',
  // Opens the panel at its submenu, and the panel needs a server. The page ⋯ menu has it too.
  'open-in': 'server',
  copy: 'server',
  stable: 'workspace'
}

export function devToolWorks(id: DevToolId, facts: DevToolFacts): boolean {
  return facts[NEEDS[id]]
}

/** The saved pins: known tools, each once, at most four. Nothing saved yet: the defaults. */
export function parsePins(raw: unknown): DevToolId[] {
  if (typeof raw !== 'object' || raw === null || !('pins' in raw) || !Array.isArray(raw.pins)) {
    return [...DEFAULT_PINS]
  }
  const pins: DevToolId[] = []
  for (const value of raw.pins) {
    if (isDevToolId(value) && !pins.includes(value) && pins.length < MAX_PINS) {
      pins.push(value)
    }
  }
  return pins
}

export type PinChange = { pins: DevToolId[]; outcome: 'pinned' | 'unpinned' | 'full' }

/** Pins or unpins a tool. A fifth pin is refused: the list stays as it was. */
export function togglePin(pins: readonly DevToolId[], id: DevToolId): PinChange {
  if (pins.includes(id)) {
    return { pins: pins.filter((pin) => pin !== id), outcome: 'unpinned' }
  }
  if (pins.length >= MAX_PINS) {
    return { pins: [...pins], outcome: 'full' }
  }
  return { pins: [...pins, id], outcome: 'pinned' }
}

/** The pins the hover row shows on this page, in pin order. */
export function shownPins(pins: readonly DevToolId[], facts: DevToolFacts): DevToolId[] {
  return pins.filter((id) => devToolWorks(id, facts))
}
