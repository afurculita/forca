// Forca fork: saved session recaps (one JSON file per chat) and the recap model choice, on the
// chat's host under ~/.orca so a headless host keeps them too.
import { readFile, readdir, rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { writeFileAtomic } from '../trackers/atomic-write'
import {
  DEFAULT_SESSION_RECAP_CONFIG,
  isSessionRecapAwayMinutes,
  isSessionRecapModel,
  type SessionRecapConfig,
  type SessionRecapFacts,
  type SessionRecapRecord,
  type SessionRecapSummary
} from '../../../shared/fleet/session-recap/session-recap-types'

const folder = () => join(homedir(), '.orca', 'fleet-session-recaps')
const configPath = () => join(homedir(), '.orca', 'fleet-session-recap.json')
/** Recaps of chats nobody touched for this long are removed when the next one is saved. */
const KEEP_MS = 30 * 24 * 60 * 60 * 1000
const PRUNE_EVERY_MS = 6 * 60 * 60 * 1000
let lastPrune = 0

/** File-safe session ids only; anything else could escape the folder. */
function recapPath(sessionId: string): string {
  if (!/^[\w.-]{1,200}$/.test(sessionId) || sessionId.startsWith('.')) {
    throw new Error('Invalid session id')
  }
  return join(folder(), `${sessionId}.json`)
}

async function readJson(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return null
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Enough of the shape to draw; the file is only ever written by this module. */
function isFacts(value: unknown): value is SessionRecapFacts {
  return isObject(value) && Array.isArray(value.files) && Array.isArray(value.agents)
}

function isSummary(value: unknown): value is SessionRecapSummary {
  return isObject(value) && typeof value.headline === 'string' && Array.isArray(value.done)
}

export async function readSessionRecap(sessionId: string): Promise<SessionRecapRecord> {
  const value = await readJson(recapPath(sessionId))
  const facts = isObject(value) && isFacts(value.facts) ? value.facts : undefined
  const summary = isObject(value) && isSummary(value.summary) ? value.summary : undefined
  return { sessionId, ...(facts ? { facts } : {}), ...(summary ? { summary } : {}) }
}

async function pruneOldRecaps(now: number): Promise<void> {
  if (now - lastPrune < PRUNE_EVERY_MS) {
    return
  }
  lastPrune = now
  const names = await readdir(folder()).catch((): string[] => [])
  for (const name of names) {
    const file = join(folder(), name)
    const info = await stat(file).catch(() => null)
    if (info && now - info.mtimeMs > KEEP_MS) {
      await rm(file, { force: true }).catch(() => undefined)
    }
  }
}

async function writeSessionRecap(record: SessionRecapRecord): Promise<SessionRecapRecord> {
  await writeFileAtomic(recapPath(record.sessionId), JSON.stringify(record))
  void pruneOldRecaps(Date.now())
  return record
}

export async function saveSessionRecapFacts(
  sessionId: string,
  facts: SessionRecapFacts
): Promise<SessionRecapRecord> {
  return writeSessionRecap({ ...(await readSessionRecap(sessionId)), facts })
}

export async function saveSessionRecapSummary(
  sessionId: string,
  facts: SessionRecapFacts,
  summary: SessionRecapSummary
): Promise<SessionRecapRecord> {
  return writeSessionRecap({ sessionId, facts, summary })
}

export async function readSessionRecapConfig(): Promise<SessionRecapConfig> {
  const value = await readJson(configPath())
  const saved = isObject(value) ? value : {}
  return {
    model: isSessionRecapModel(saved.model) ? saved.model : DEFAULT_SESSION_RECAP_CONFIG.model,
    awayMinutes: isSessionRecapAwayMinutes(saved.awayMinutes)
      ? saved.awayMinutes
      : DEFAULT_SESSION_RECAP_CONFIG.awayMinutes
  }
}

/** Merges a partial change into the saved choice. */
export async function saveSessionRecapConfig(
  change: Partial<SessionRecapConfig>
): Promise<SessionRecapConfig> {
  const config = { ...(await readSessionRecapConfig()), ...change }
  await writeFileAtomic(configPath(), JSON.stringify(config, null, 2))
  return config
}
