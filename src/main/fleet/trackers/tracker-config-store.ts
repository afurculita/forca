import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFileAtomic } from './atomic-write'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  EMPTY_FLEET_TRACKERS_CONFIG,
  type CustomTrackerConfig,
  type FleetTrackersConfig,
  type LocalKeys,
  type LocalStoreKind
} from '../../../shared/fleet/trackers/tracker-types'
import { jsonRecord } from '../../../shared/fleet/trackers/json-record'
import { prefixProblem } from '../../../shared/fleet/trackers/task-keys'

export function fleetTrackersDir(): string {
  return join(homedir(), '.orca', 'fleet-trackers')
}

function configPath(): string {
  return join(fleetTrackersDir(), 'config.json')
}

export async function readTrackersConfig(): Promise<FleetTrackersConfig> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(configPath(), 'utf8'))
  } catch {
    return structuredClone(EMPTY_FLEET_TRACKERS_CONFIG)
  }
  return normalizeConfig(raw)
}

function normalizeConfig(raw: unknown): FleetTrackersConfig {
  const config = structuredClone(EMPTY_FLEET_TRACKERS_CONFIG)
  const value = jsonRecord(raw)
  if (!value) {
    return config
  }
  if (Array.isArray(value.custom)) {
    for (const entry of value.custom) {
      const custom = normalizeCustom(entry)
      if (custom) {
        config.custom.push(custom)
      }
    }
  }
  const localStores = jsonRecord(value.localStores)
  if (localStores) {
    for (const [repoId, kind] of Object.entries(localStores)) {
      if (kind === 'app' || kind === 'repo') {
        config.localStores[repoId] = kind
      }
    }
  }
  const localFolders = jsonRecord(value.localFolders)
  if (localFolders) {
    for (const [repoId, folder] of Object.entries(localFolders)) {
      if (typeof folder === 'string' && folder.trim()) {
        config.localFolders[repoId] = folder.trim()
      }
    }
  }
  const localKeys = jsonRecord(value.localKeys)
  if (localKeys) {
    for (const [repoId, keys] of Object.entries(localKeys)) {
      const normal = normalizeLocalKeys(keys)
      if (normal) {
        config.localKeys[repoId] = normal
      }
    }
  }
  return config
}

/** A saved `{ prefix, old }`, or null when the prefix is not a valid one. */
export function normalizeLocalKeys(raw: unknown): LocalKeys | null {
  const value = jsonRecord(raw)
  if (!value || typeof value.prefix !== 'string' || prefixProblem(value.prefix)) {
    return null
  }
  const prefix = value.prefix.trim().toUpperCase()
  const old = Array.isArray(value.old)
    ? value.old
        .filter((entry): entry is string => typeof entry === 'string' && !prefixProblem(entry))
        .map((entry) => entry.trim().toUpperCase())
        .filter((entry) => entry !== prefix)
    : []
  return { prefix, old: [...new Set(old)] }
}

function normalizeCustom(entry: unknown): CustomTrackerConfig | null {
  const e = jsonRecord(entry)
  if (!e) {
    return null
  }
  if (typeof e.id !== 'string' || typeof e.name !== 'string' || typeof e.command !== 'string') {
    return null
  }
  const env: Record<string, string> = {}
  const rawEnv = jsonRecord(e.env)
  if (rawEnv) {
    for (const [key, val] of Object.entries(rawEnv)) {
      if (typeof val === 'string') {
        env[key] = val
      }
    }
  }
  return {
    id: e.id,
    name: e.name,
    command: e.command,
    args: Array.isArray(e.args) ? e.args.filter((a): a is string => typeof a === 'string') : [],
    cwd: typeof e.cwd === 'string' && e.cwd ? e.cwd : null,
    env
  }
}

function writeConfig(config: FleetTrackersConfig): Promise<void> {
  return writeFileAtomic(configPath(), `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
}

export async function saveCustomTracker(
  input: Omit<CustomTrackerConfig, 'id'> & { id?: string }
): Promise<CustomTrackerConfig> {
  const config = await readTrackersConfig()
  const custom: CustomTrackerConfig = { ...input, id: input.id ?? randomUUID().slice(0, 8) }
  const index = config.custom.findIndex((entry) => entry.id === custom.id)
  if (index !== -1) {
    config.custom[index] = custom
  } else {
    config.custom.push(custom)
  }
  await writeConfig(config)
  return custom
}

export async function removeCustomTracker(id: string): Promise<void> {
  const config = await readTrackersConfig()
  config.custom = config.custom.filter((entry) => entry.id !== id)
  await writeConfig(config)
}

/**
 * Saves the choice, 'app' too: with no choice saved a project defaults to a folder.
 * `folder` is kept only for a 'repo' store; null or the default folder clears it.
 */
export async function setLocalStoreKind(
  repoId: string,
  kind: LocalStoreKind,
  folder: string | null = null
): Promise<void> {
  const config = await readTrackersConfig()
  config.localStores[repoId] = kind
  if (kind === 'repo' && folder && folder !== DEFAULT_LOCAL_TASK_FOLDER) {
    config.localFolders[repoId] = folder
  } else {
    delete config.localFolders[repoId]
  }
  await writeConfig(config)
}

/** Saves key prefixes for the given projects; others stay as they are. */
export async function saveLocalKeys(changes: Record<string, LocalKeys>): Promise<void> {
  const config = await readTrackersConfig()
  Object.assign(config.localKeys, changes)
  await writeConfig(config)
}
