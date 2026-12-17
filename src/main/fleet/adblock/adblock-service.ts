// Forca fork: keeps the running engines, rebuilds them when lists or settings change, and updates
// the lists once a day (fleet/plans/adblock.md).
import { createHash } from 'node:crypto'
import { app, powerMonitor } from 'electron'
import {
  adblockListViews,
  chooseAdblockSources,
  type AdblockCatalogEntry,
  type AdblockSettings,
  type AdblockState
} from '../../../shared/fleet/adblock/adblock-types'
import {
  adblockListsReachable,
  buildEnginesInWorker,
  ensureAdblockDirs,
  fetchCatalog,
  fetchLists,
  fetchResources,
  readCachedCatalog,
  readCachedResources,
  readSavedEngines,
  saveEngines
} from './adblock-lists'
import { AdblockEngine, adblockNativePath, loadAdblockNative } from './adblock-native'
import { readAdblockSettings, writeAdblockSettings } from './adblock-settings-store'

export type AdblockEngines = { others: AdblockEngine; all: AdblockEngine }

const DAY_MS = 24 * 60 * 60_000
// A failed update tries again after an hour, then two, four… up to a day.
const RETRY_FIRST_MS = 60 * 60_000

let engines: AdblockEngines | null = null
let catalog: AdblockCatalogEntry[] = []
let updatedAt: number | null = null
let ruleCount = 0
let error: string | null = null
let running: Promise<void> | null = null
let again: { force: boolean } | null = null
let started = false
let failedUpdates = 0
let staleTimer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

export function adblockEngines(): AdblockEngines | null {
  return engines
}

export function onAdblockChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function changed(): void {
  for (const listener of listeners) {
    listener()
  }
}

function languages(): string[] {
  return [...app.getPreferredSystemLanguages(), app.getLocale()]
}

export function adblockState(): AdblockState {
  const settings = readAdblockSettings()
  return {
    settings,
    lists: adblockListViews(catalog, settings, languages()),
    updatedAt,
    updating: running !== null,
    ruleCount,
    error,
    available: loadAdblockNative() !== null
  }
}

/** What the built engines depend on: the chosen lists and the user's own rules. */
function engineKey(settings: AdblockSettings): string {
  const sources = chooseAdblockSources(catalog, settings, languages())
  return createHash('sha256')
    .update(JSON.stringify({ sources, myFilters: settings.myFilters }))
    .digest('hex')
}

function loadEngines(saved: { others: ArrayBuffer; all: ArrayBuffer }, resources: unknown[]): void {
  const native = loadAdblockNative()
  if (!native) {
    return
  }
  const next = {
    others: AdblockEngine.fromSaved(native, saved.others),
    all: AdblockEngine.fromSaved(native, saved.all)
  }
  // Saved engines do not keep the page-script files, so they are given again after each load.
  next.others.useResources(resources)
  next.all.useResources(resources)
  engines = next
}

async function rebuild(force: boolean): Promise<void> {
  const native = loadAdblockNative()
  if (!native) {
    return
  }
  await ensureAdblockDirs()
  try {
    catalog = await fetchCatalog(force)
  } catch (catalogError) {
    if (catalog.length === 0) {
      throw catalogError
    }
  }
  const settings = readAdblockSettings()
  const sources = chooseAdblockSources(catalog, settings, languages())
  const [others, all, resources] = await Promise.all([
    fetchLists(sources.others, force),
    fetchLists(sources.all, force),
    fetchResources(force)
  ])
  const output = await buildEnginesInWorker({
    nativePath: adblockNativePath(),
    others: others.lists,
    all: all.lists,
    myFilters: settings.myFilters
  })
  const key = engineKey(settings)
  loadEngines(output, resources)
  ruleCount = output.ruleCount
  updatedAt = Date.now()
  const failed = others.failed + all.failed
  error = failed > 0 ? `${failed} list${failed === 1 ? '' : 's'} could not be downloaded` : null
  await saveEngines(output, key)
}

function isStale(): boolean {
  return !updatedAt || Date.now() - updatedAt > DAY_MS
}

/**
 * One timer for the moment the lists turn a day old, in place of an hourly check. While blocking
 * is off there is none; turning it on sets it again.
 */
function scheduleStaleCheck(): void {
  if (staleTimer) {
    clearTimeout(staleTimer)
    staleTimer = null
  }
  // A running update schedules again when it ends.
  if (!started || running || readAdblockSettings().level === 'off') {
    return
  }
  const dueIn = updatedAt ? updatedAt + DAY_MS - Date.now() + 1 : 0
  const delay = dueIn > 0 ? dueIn : Math.min(DAY_MS, RETRY_FIRST_MS * 2 ** failedUpdates)
  staleTimer = setTimeout(() => {
    staleTimer = null
    if (readAdblockSettings().level !== 'off' && isStale()) {
      void updateAdblockLists(false)
    } else {
      scheduleStaleCheck()
    }
  }, delay)
  staleTimer.unref()
}

/** Downloads (when old, or always with `force`) and rebuilds; calls made meanwhile run once after. */
export function updateAdblockLists(force: boolean): Promise<void> {
  if (running) {
    again = { force: force || (again?.force ?? false) }
    return running
  }
  running = rebuild(force)
    .then(() => {
      failedUpdates = 0
    })
    .catch((buildError: unknown) => {
      failedUpdates += 1
      error = buildError instanceof Error ? buildError.message : String(buildError)
      console.warn('[adblock] update failed:', buildError)
    })
    .finally(() => {
      running = null
      changed()
      const next = again
      again = null
      if (next) {
        void updateAdblockLists(next.force)
      } else {
        scheduleStaleCheck()
      }
    })
  changed()
  return running
}

export function applyAdblockSettings(change: Partial<AdblockSettings>): AdblockSettings {
  const before = engineKey(readAdblockSettings())
  const next = writeAdblockSettings(change)
  if (next.level !== 'off' && (engineKey(next) !== before || !engines)) {
    void updateAdblockLists(false)
  }
  scheduleStaleCheck()
  changed()
  return next
}

/** Loads the saved engines at once, then updates in the background when they are a day old. */
export async function startAdblock(): Promise<void> {
  if (!loadAdblockNative() || !adblockListsReachable()) {
    return
  }
  catalog = (await readCachedCatalog()) ?? []
  const saved = await readSavedEngines()
  if (saved) {
    loadEngines(saved, await readCachedResources())
    updatedAt = saved.updatedAt
    ruleCount = saved.ruleCount
    changed()
  }
  started = true
  // Timers do not count time asleep, so a wake works the due time out again from the clock.
  powerMonitor.on('resume', scheduleStaleCheck)
  const settings = readAdblockSettings()
  if (
    settings.level !== 'off' &&
    (!saved || isStale() || catalog.length === 0 || saved.key !== engineKey(settings))
  ) {
    void updateAdblockLists(false)
  } else {
    scheduleStaleCheck()
  }
}
