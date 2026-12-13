import type { Repo } from '../../../shared/repository/repo-types'
import {
  customAdapterId,
  type TrackerAdapterId,
  type TrackerCapability,
  type TrackerStatus
} from '../../../shared/fleet/trackers/tracker-types'
import { createAsanaAdapter } from './asana/asana-adapter'
import { createCommandAdapter } from './custom/command-adapter'
import { createLocalAdapter } from './local/local-adapter'
import { TrackerUserError, type TrackerAdapter } from './tracker-adapter'
import { readTrackersConfig } from './tracker-config-store'

let asana: TrackerAdapter | null = null
const customAdapters = new Map<string, { signature: string; adapter: TrackerAdapter }>()

/** Resolves a tracker for one request; Custom adapters rebuild when their config changes. */
export async function trackerAdapter(
  id: TrackerAdapterId,
  listRepos: () => Repo[]
): Promise<TrackerAdapter> {
  if (id === 'asana') {
    asana ??= createAsanaAdapter()
    return asana
  }
  if (id === 'local') {
    return createLocalAdapter(listRepos)
  }
  const config = (await readTrackersConfig()).custom.find(
    (entry) => customAdapterId(entry.id) === id
  )
  if (!config) {
    throw new TrackerUserError('That custom tracker was removed.')
  }
  const signature = JSON.stringify(config)
  const cached = customAdapters.get(id)
  if (cached?.signature === signature) {
    return cached.adapter
  }
  const adapter = createCommandAdapter(config)
  customAdapters.set(id, { signature, adapter })
  return adapter
}

export async function allTrackerIds(): Promise<TrackerAdapterId[]> {
  return [
    'asana',
    'local',
    ...(await readTrackersConfig()).custom.map((entry) => customAdapterId(entry.id))
  ]
}

export async function allTrackerStatuses(listRepos: () => Repo[]): Promise<TrackerStatus[]> {
  const ids = await allTrackerIds()
  return Promise.all(ids.map(async (id) => (await trackerAdapter(id, listRepos)).status()))
}

/** Thrown when a tracker lacks an optional part, for example a script without comments. */
export function unsupported(capability: TrackerCapability): never {
  throw new TrackerUserError(`This tracker does not support "${capability}".`)
}
