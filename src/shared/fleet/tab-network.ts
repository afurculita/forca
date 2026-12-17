import { headersOriginOf, parseTabHeaders, type TabHeader } from './tab-network-headers'
import { parseApiRoutes, type ApiRoute } from './tab-network-routes'
import { parseFakes, type FakeResponse } from './tab-fakes'
import type { FleetTabRequestsApi } from './tab-requests'
import type { FleetScreenSizesApi } from './screen-sizes'
import {
  NO_TAB_EMULATION,
  isTabEmulationDefault,
  parseTabEmulation,
  type TabEmulation
} from './tab-emulation'

// Forca fork (LOCAL-273, LOCAL-276, LOCAL-277, LOCAL-274, LOCAL-279): network and page settings for one browser tab, applied through the
// Chrome DevTools Protocol on that tab only. Main keeps them in memory, so they end with the app.

export const FLEET_TAB_NETWORK_CHANNELS = {
  read: 'fleet:tabNetwork:read',
  set: 'fleet:tabNetwork:set',
  /** Main → app windows: a tab's settings changed. */
  changed: 'fleet:tabNetwork:changed'
} as const

/** Fastest first, the order the menu lists them in. */
export const TAB_NETWORK_SPEEDS = ['4g', 'fast-3g', 'slow-3g', 'offline'] as const
export type TabNetworkSpeed = (typeof TAB_NETWORK_SPEEDS)[number]

export type FleetTabNetwork = {
  /** Null: no limit. */
  speed: TabNetworkSpeed | null
  /** Extra request headers (LOCAL-276). Values may be secrets: never logged, never saved. */
  headers: TabHeader[]
  /** The one site the headers go to, e.g. `http://localhost:3000`; null sends them everywhere. */
  headersOrigin: string | null
  disableCache: boolean
  bypassServiceWorker: boolean
  /** API switches (LOCAL-277): requests to one address go to another. */
  apiRoutes: ApiRoute[]
  /** Fake answers turned on in this tab (LOCAL-274); the project keeps the saved list. */
  fakes: FakeResponse[]
  /** Color scheme, motion, contrast and language (LOCAL-279). */
  emulation: TabEmulation
}

export const NO_TAB_NETWORK: FleetTabNetwork = {
  speed: null,
  headers: [],
  headersOrigin: null,
  disableCache: false,
  bypassServiceWorker: false,
  apiRoutes: [],
  fakes: [],
  emulation: NO_TAB_EMULATION
}

export type FleetTabNetworkChange = Partial<FleetTabNetwork>

export type FleetTabNetworkFailure = 'no-page' | 'busy' | 'failed'

export type FleetTabNetworkResult =
  | { ok: true; settings: FleetTabNetwork }
  | { ok: false; reason: FleetTabNetworkFailure }

export type FleetTabNetworkEvent = { browserPageId: string; settings: FleetTabNetwork }

export type FleetTabNetworkApi = {
  read: (browserPageId: string) => Promise<FleetTabNetwork>
  set: (browserPageId: string, change: FleetTabNetworkChange) => Promise<FleetTabNetworkResult>
  /** Returns unsubscribe. */
  onChanged: (listener: (event: FleetTabNetworkEvent) => void) => () => void
  /** The tab's recent requests (LOCAL-274, LOCAL-275). */
  requests: FleetTabRequestsApi
  /** One page at several widths, scrolling and reloading together (LOCAL-278). */
  screenSizes: FleetScreenSizesApi
}

export type NetworkConditions = {
  offline: boolean
  /** Milliseconds added to each request. */
  latency: number
  /** Bytes per second; -1 is no limit. */
  downloadThroughput: number
  uploadThroughput: number
}

const NO_LIMIT: NetworkConditions = {
  offline: false,
  latency: 0,
  downloadThroughput: -1,
  uploadThroughput: -1
}

// The same numbers as Chrome DevTools' presets (Fast 4G for "4G").
const CONDITIONS: Record<TabNetworkSpeed, NetworkConditions> = {
  offline: { ...NO_LIMIT, offline: true },
  'slow-3g': {
    offline: false,
    latency: 2_000,
    downloadThroughput: ((500 * 1000) / 8) * 0.8,
    uploadThroughput: ((500 * 1000) / 8) * 0.8
  },
  'fast-3g': {
    offline: false,
    latency: 562.5,
    downloadThroughput: ((1.6 * 1000 * 1000) / 8) * 0.9,
    uploadThroughput: ((750 * 1000) / 8) * 0.9
  },
  '4g': {
    offline: false,
    latency: 165,
    downloadThroughput: ((9 * 1000 * 1000) / 8) * 0.9,
    uploadThroughput: ((1.5 * 1000 * 1000) / 8) * 0.9
  }
}

/** Parameters for CDP `Network.emulateNetworkConditions`. */
export function speedConditions(speed: TabNetworkSpeed | null): NetworkConditions {
  return speed ? CONDITIONS[speed] : NO_LIMIT
}

export function isTabNetworkSpeed(value: unknown): value is TabNetworkSpeed {
  return TAB_NETWORK_SPEEDS.some((speed) => speed === value)
}

/** True when the tab has nothing set, so nothing needs the debugger. */
export function isTabNetworkDefault(settings: FleetTabNetwork): boolean {
  return (
    settings.speed === null &&
    settings.headers.length === 0 &&
    !settings.disableCache &&
    !settings.bypassServiceWorker &&
    settings.apiRoutes.length === 0 &&
    settings.fakes.length === 0 &&
    isTabEmulationDefault(settings.emulation)
  )
}

/** A change from the renderer, checked field by field. Null when it holds nothing valid. */
export function parseTabNetworkChange(value: unknown): FleetTabNetworkChange | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const change: FleetTabNetworkChange = {}
  if ('speed' in value && (value.speed === null || isTabNetworkSpeed(value.speed))) {
    change.speed = value.speed
  }
  if ('headers' in value) {
    const headers = parseTabHeaders(value.headers)
    if (!headers) {
      return null
    }
    change.headers = headers
  }
  if ('headersOrigin' in value) {
    const origin =
      typeof value.headersOrigin === 'string' ? headersOriginOf(value.headersOrigin) : null
    if (value.headersOrigin !== null && origin !== value.headersOrigin) {
      return null
    }
    change.headersOrigin = origin
  }
  if ('disableCache' in value && typeof value.disableCache === 'boolean') {
    change.disableCache = value.disableCache
  }
  if ('bypassServiceWorker' in value && typeof value.bypassServiceWorker === 'boolean') {
    change.bypassServiceWorker = value.bypassServiceWorker
  }
  if ('apiRoutes' in value) {
    const routes = parseApiRoutes(value.apiRoutes)
    if (!routes) {
      return null
    }
    change.apiRoutes = routes
  }
  if ('fakes' in value) {
    const fakes = parseFakes(value.fakes)
    if (!fakes) {
      return null
    }
    change.fakes = fakes
  }
  if ('emulation' in value) {
    const emulation = parseTabEmulation(value.emulation)
    if (!emulation) {
      return null
    }
    change.emulation = emulation
  }
  return Object.keys(change).length > 0 ? change : null
}
