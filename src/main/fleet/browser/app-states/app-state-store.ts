import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  MAX_STATES_PER_ORIGIN,
  parseAppStateData,
  parseAppStateIndex,
  type FleetAppStateData,
  type FleetAppStateSummary
} from '../../../../shared/fleet/app-states'

// Forca fork (LOCAL-270): saved app states live in their own folder in Forca's user data, readable
// by this user only, as they hold sign-in cookies. An index lists them; each state's cookies and
// storage sit in a file of their own, read only when it is restored. Nothing here is ever logged.

const DIR_NAME = 'forca-app-states'
const INDEX_NAME = 'index.json'
const OWNER_ONLY_DIR = 0o700
const OWNER_ONLY_FILE = 0o600

let cached: Promise<FleetAppStateSummary[]> | null = null
let writes: Promise<unknown> = Promise.resolve()

function dirPath(): string {
  return join(app.getPath('userData'), DIR_NAME)
}

function dataPath(id: string): string {
  return join(dirPath(), `${id}.json`)
}

async function ensureDir(): Promise<void> {
  await mkdir(dirPath(), { recursive: true, mode: OWNER_ONLY_DIR })
  // mkdir's mode is ignored for a folder that already exists, or narrowed by umask only.
  await chmod(dirPath(), OWNER_ONLY_DIR)
}

/** Writes through a temp file so a crash never leaves half a file, owner-only from the start. */
async function writePrivate(file: string, text: string): Promise<void> {
  await writeFile(`${file}.tmp`, text, { mode: OWNER_ONLY_FILE })
  await chmod(`${file}.tmp`, OWNER_ONLY_FILE)
  await rename(`${file}.tmp`, file)
}

async function load(): Promise<FleetAppStateSummary[]> {
  try {
    return parseAppStateIndex(JSON.parse(await readFile(join(dirPath(), INDEX_NAME), 'utf8')))
  } catch {
    // No file yet, or a broken one: start with none.
    return []
  }
}

export function readAppStates(): Promise<FleetAppStateSummary[]> {
  cached ??= load()
  return cached
}

/** Runs changes one at a time, in order, so two quick saves never lose one. */
function queue<T>(run: () => Promise<T>): Promise<T> {
  const next = writes.then(run, run)
  writes = next.catch(() => undefined)
  return next
}

async function saveIndex(states: FleetAppStateSummary[]): Promise<void> {
  cached = Promise.resolve(states)
  await ensureDir()
  await writePrivate(join(dirPath(), INDEX_NAME), JSON.stringify({ states }))
}

/** Saves a state; one with the same name for the same origin is replaced. */
export function addAppState(
  summary: Omit<FleetAppStateSummary, 'id'>,
  data: FleetAppStateData
): Promise<FleetAppStateSummary> {
  return queue(async () => {
    const states = await readAppStates()
    const replaced = states.filter(
      (state) => state.origin === summary.origin && state.name === summary.name
    )
    const state: FleetAppStateSummary = { id: randomUUID(), ...summary }
    await ensureDir()
    await writePrivate(dataPath(state.id), JSON.stringify(data))
    const kept = states.filter((entry) => !replaced.includes(entry))
    // The oldest states of this origin go once there are too many.
    const sameOrigin = kept.filter((entry) => entry.origin === summary.origin)
    const dropped = sameOrigin
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(MAX_STATES_PER_ORIGIN - 1)
    const next = [state, ...kept.filter((entry) => !dropped.includes(entry))]
    await saveIndex(next)
    await Promise.all(
      [...replaced, ...dropped].map((entry) => rm(dataPath(entry.id), { force: true }))
    )
    return state
  })
}

export async function readAppStateData(id: string): Promise<FleetAppStateData | null> {
  const states = await readAppStates()
  if (!states.some((state) => state.id === id)) {
    return null
  }
  try {
    return parseAppStateData(JSON.parse(await readFile(dataPath(id), 'utf8')))
  } catch {
    return null
  }
}

export function removeAppState(id: string): Promise<boolean> {
  return queue(async () => {
    const states = await readAppStates()
    if (!states.some((state) => state.id === id)) {
      return false
    }
    await saveIndex(states.filter((state) => state.id !== id))
    await rm(dataPath(id), { force: true })
    return true
  })
}
