import { localPageAddress } from './local-pages'

/**
 * Saved app states (LOCAL-270): a local page's cookies, localStorage and sessionStorage kept
 * under a name ("admin logged in", "empty cart") and written back later. Snapshots hold sign-in
 * cookies, so they stay in Forca's own folder on this Mac and are never logged or sent anywhere.
 */

export const FLEET_APP_STATE_CHANNELS = {
  list: 'fleet:appStates:list',
  save: 'fleet:appStates:save',
  restore: 'fleet:appStates:restore',
  remove: 'fleet:appStates:remove',
  reset: 'fleet:appStates:reset'
} as const

export type FleetSavedCookie = {
  name: string
  value: string
  domain?: string
  hostOnly?: boolean
  path?: string
  secure?: boolean
  httpOnly?: boolean
  session?: boolean
  expirationDate?: number
  sameSite: 'unspecified' | 'no_restriction' | 'lax' | 'strict'
}

export type FleetStorageEntries = [key: string, value: string][]

export type FleetAppStateSummary = {
  id: string
  name: string
  /** `http://localhost:3000`: the page origin the storage belongs to. */
  origin: string
  savedAt: number
  cookies: number
  localItems: number
  sessionItems: number
}

export type FleetAppStateData = {
  cookies: FleetSavedCookie[]
  local: FleetStorageEntries
  session: FleetStorageEntries
}

/** Why a save or restore did not happen; the renderer words it for the person. */
export type FleetAppStateFailure =
  | 'not-local'
  | 'no-name'
  | 'storage-read'
  | 'storage-write'
  | 'too-big'
  | 'gone'
  | 'other-origin'
  | 'failed'

export type FleetAppStateResult =
  | { ok: true; state: FleetAppStateSummary }
  | { ok: false; reason: FleetAppStateFailure; origin?: string }

export type FleetAppStatesApi = {
  /** The states saved for this page's origin, newest first. Empty for a page that is not local. */
  list: (pageUrl: string) => Promise<FleetAppStateSummary[]>
  /** Saves the page's state now; a state with the same name for this origin is replaced. */
  save: (browserPageId: string, name: string) => Promise<FleetAppStateResult>
  /** Clears the page's cookies and storage, writes the saved ones back, then reloads it. */
  restore: (browserPageId: string, id: string) => Promise<FleetAppStateResult>
  remove: (id: string) => Promise<boolean>
  /**
   * Clears the page origin's cache, service workers and storage, and its host's cookies unless
   * `keepCookies`, then reloads it (LOCAL-272).
   */
  reset: (browserPageId: string, keepCookies: boolean) => Promise<FleetOriginResetResult>
}

export type FleetOriginResetResult = { ok: true } | { ok: false; reason: 'not-local' | 'failed' }

export const MAX_STATE_NAME_LENGTH = 60
export const MAX_STATES_PER_ORIGIN = 30
/** localStorage is capped near 5 MB per origin; anything past this is not a normal app. */
export const MAX_STATE_BYTES = 12 * 1024 * 1024

/** A typed name, trimmed; null when empty, too long or holding control characters. */
export function normalizeStateName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  // eslint-disable-next-line no-control-regex
  const control = /[\u0000-\u001f\u007f]/
  return trimmed && trimmed.length <= MAX_STATE_NAME_LENGTH && !control.test(trimmed)
    ? trimmed
    : null
}

/** The origin a local page's state belongs to, or null for a page that is not local. */
export function localStateOrigin(url: string): string | null {
  if (!localPageAddress(url)) {
    return null
  }
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/** True when a cookie is sent to `host`: its own host-only cookie, or a domain cookie above it. */
export function cookieAppliesToHost(
  cookie: Pick<FleetSavedCookie, 'domain' | 'hostOnly'>,
  host: string
): boolean {
  const domain = (cookie.domain ?? '').replace(/^\./, '').toLowerCase()
  const target = host.replace(/^\[|\]$/g, '').toLowerCase()
  if (!domain) {
    return false
  }
  return cookie.hostOnly ? domain === target : domain === target || target.endsWith(`.${domain}`)
}

function field(record: object, key: string): unknown {
  return Object.entries(record).find(([name]) => name === key)?.[1]
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function optionalBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

const SAME_SITE = ['unspecified', 'no_restriction', 'lax', 'strict'] as const

function sameSiteOf(value: unknown): FleetSavedCookie['sameSite'] {
  return SAME_SITE.find((entry) => entry === value) ?? 'unspecified'
}

/** One cookie as read from a jar or a saved file, keeping only the fields a jar can take back. */
export function parseSavedCookie(value: unknown): FleetSavedCookie | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const name = field(value, 'name')
  const cookieValue = field(value, 'value')
  if (typeof name !== 'string' || typeof cookieValue !== 'string') {
    return null
  }
  const expirationDate = field(value, 'expirationDate')
  return {
    name,
    value: cookieValue,
    domain: optionalString(field(value, 'domain')),
    hostOnly: optionalBoolean(field(value, 'hostOnly')),
    path: optionalString(field(value, 'path')),
    secure: optionalBoolean(field(value, 'secure')),
    httpOnly: optionalBoolean(field(value, 'httpOnly')),
    session: optionalBoolean(field(value, 'session')),
    expirationDate: typeof expirationDate === 'number' ? expirationDate : undefined,
    sameSite: sameSiteOf(field(value, 'sameSite'))
  }
}

export function parseStorageEntries(value: unknown): FleetStorageEntries | null {
  if (!Array.isArray(value)) {
    return null
  }
  const entries: FleetStorageEntries = []
  for (const entry of value) {
    if (
      Array.isArray(entry) &&
      entry.length === 2 &&
      typeof entry[0] === 'string' &&
      typeof entry[1] === 'string'
    ) {
      entries.push([entry[0], entry[1]])
    }
  }
  return entries
}

/** What the page's storage script returned, or null when the page could not read its storage. */
export function parseStorageDump(value: unknown): Omit<FleetAppStateData, 'cookies'> | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const local = parseStorageEntries(field(value, 'local'))
  const session = parseStorageEntries(field(value, 'session'))
  return local && session ? { local, session } : null
}

export function parseAppStateData(value: unknown): FleetAppStateData | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const storage = parseStorageDump(value)
  const cookies = field(value, 'cookies')
  if (!storage || !Array.isArray(cookies)) {
    return null
  }
  return {
    cookies: cookies.map(parseSavedCookie).filter((cookie) => cookie !== null),
    ...storage
  }
}

/** Reads the saved list, dropping malformed and duplicate entries so a bad file never breaks the menu. */
export function parseAppStateIndex(raw: unknown): FleetAppStateSummary[] {
  const entries =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? field(raw, 'states') : null
  if (!Array.isArray(entries)) {
    return []
  }
  const seen = new Set<string>()
  const states: FleetAppStateSummary[] = []
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      continue
    }
    const id = field(entry, 'id')
    const name = normalizeStateName(field(entry, 'name'))
    const origin = field(entry, 'origin')
    const numbers = ['savedAt', 'cookies', 'localItems', 'sessionItems'].map((key) =>
      field(entry, key)
    )
    const [savedAt, cookies, localItems, sessionItems] = numbers
    if (
      typeof id !== 'string' ||
      !/^[a-z0-9-]{1,64}$/i.test(id) ||
      seen.has(id) ||
      !name ||
      typeof origin !== 'string' ||
      localStateOrigin(origin) !== origin ||
      typeof savedAt !== 'number' ||
      typeof cookies !== 'number' ||
      typeof localItems !== 'number' ||
      typeof sessionItems !== 'number'
    ) {
      continue
    }
    seen.add(id)
    states.push({ id, name, origin, savedAt, cookies, localItems, sessionItems })
  }
  return states
}

/** Runs in the page's isolated world: its origin's localStorage and sessionStorage, as pairs. */
export const STORAGE_READ_SCRIPT = `(() => {
  const read = (store) => {
    const out = []
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i)
      if (key !== null) out.push([key, store.getItem(key) ?? ''])
    }
    return out
  }
  try {
    return { local: read(window.localStorage), session: read(window.sessionStorage) }
  } catch {
    return null
  }
})()`

/** Runs in the page's isolated world: replaces its storage with the saved pairs. */
export function storageWriteScript(data: Omit<FleetAppStateData, 'cookies'>): string {
  return `((data) => {
  const write = (store, entries) => {
    store.clear()
    for (const [key, value] of entries) store.setItem(key, value)
  }
  try {
    write(window.localStorage, data.local)
    write(window.sessionStorage, data.session)
    return true
  } catch {
    return false
  }
})(${JSON.stringify(data)})`
}
