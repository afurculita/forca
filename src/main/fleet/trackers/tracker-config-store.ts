import { mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFileAtomically } from '../../filesystem/atomic-file-publication'
import {
  EMPTY_FLEET_TRACKERS_CONFIG,
  type CustomTrackerConfig,
  type FleetTrackersConfig,
  type LocalStoreKind
} from '../../../shared/fleet/trackers/tracker-types'
import { jsonRecord } from '../../../shared/fleet/trackers/json-record'

export function fleetTrackersDir(): string {
  return join(homedir(), '.orca', 'fleet-trackers')
}

function configPath(): string {
  return join(fleetTrackersDir(), 'config.json')
}

export function readTrackersConfig(): FleetTrackersConfig {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(configPath(), 'utf8'))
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
  return config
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

function writeConfig(config: FleetTrackersConfig): void {
  mkdirSync(fleetTrackersDir(), { recursive: true })
  writeFileAtomically(configPath(), `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 })
}

export function saveCustomTracker(
  input: Omit<CustomTrackerConfig, 'id'> & { id?: string }
): CustomTrackerConfig {
  const config = readTrackersConfig()
  const custom: CustomTrackerConfig = { ...input, id: input.id ?? randomUUID().slice(0, 8) }
  const index = config.custom.findIndex((entry) => entry.id === custom.id)
  if (index !== -1) {
    config.custom[index] = custom
  } else {
    config.custom.push(custom)
  }
  writeConfig(config)
  return custom
}

export function removeCustomTracker(id: string): void {
  const config = readTrackersConfig()
  config.custom = config.custom.filter((entry) => entry.id !== id)
  writeConfig(config)
}

export function setLocalStoreKind(repoId: string, kind: LocalStoreKind): void {
  const config = readTrackersConfig()
  if (kind === 'app') {
    delete config.localStores[repoId]
  } else {
    config.localStores[repoId] = kind
  }
  writeConfig(config)
}
