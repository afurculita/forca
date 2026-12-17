// Forca fork: each project's task key prefix, like FOR in FOR-12 (fleet/plans/task-keys-features.md,
// phase 1). The app's config keeps it for every project. A project whose tasks live in a folder
// also gets it in `<folder>/project.json`, so a clone on another computer shows the same keys;
// that file wins over the config.
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { LocalKeys } from '../../../../shared/fleet/trackers/tracker-types'
import {
  OLD_LOCAL_PREFIX,
  defaultPrefix,
  prefixProblem,
  prefixesOf
} from '../../../../shared/fleet/trackers/task-keys'
import { writeFileAtomic } from '../atomic-write'
import { TrackerUserError } from '../tracker-adapter'
import { normalizeLocalKeys, readTrackersConfig, saveLocalKeys } from '../tracker-config-store'
import { placeFor, type LocalTaskPlace } from './local-task-place'
import { appDataTaskFile } from './local-task-stores'

export const PROJECT_FILE = 'project.json'

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false
  )

const sameKeys = (a: LocalKeys | undefined, b: LocalKeys) =>
  !!a && a.prefix === b.prefix && a.old.join() === b.old.join()

async function readProjectFile(dir: string): Promise<LocalKeys | null> {
  try {
    return normalizeLocalKeys(JSON.parse(await readFile(join(dir, PROJECT_FILE), 'utf8')))
  } catch {
    return null
  }
}

/** Writes the folder's `project.json` when the folder exists and the file is missing or stale. */
async function syncProjectFile(place: LocalTaskPlace, keys: LocalKeys, onFile: LocalKeys | null) {
  if (place.kind !== 'repo' || sameKeys(onFile ?? undefined, keys) || !(await exists(place.dir))) {
    return
  }
  const body = { prefix: keys.prefix, old: keys.old }
  await writeFileAtomic(join(place.dir, PROJECT_FILE), `${JSON.stringify(body, null, 2)}\n`)
}

/**
 * Every project's keys. A project with none saved gets a default from its name, unique on this
 * computer, and it is saved at once so it never changes when another project is added.
 */
export async function localKeysOf(repos: readonly Repo[]): Promise<Map<string, LocalKeys>> {
  const config = await readTrackersConfig()
  const found = await Promise.all(
    repos.map(async (repo) => {
      const place = await placeFor(repo, config)
      const onFile = place.kind === 'repo' ? await readProjectFile(place.dir) : null
      const keys = onFile ?? config.localKeys[repo.id] ?? null
      // Only projects that still need a default check for tasks.
      const hasTasks =
        !keys && (await exists(place.kind === 'repo' ? place.dir : appDataTaskFile(repo.id)))
      return { repo, place, onFile, keys, hasTasks }
    })
  )
  const taken = new Set<string>([OLD_LOCAL_PREFIX])
  for (const entry of found) {
    for (const prefix of entry.keys ? prefixesOf(entry.keys) : []) {
      taken.add(prefix)
    }
  }
  // Projects that already have tasks pick first, so Forca gets FOR before an empty "foreman".
  const defaults = new Map<string, LocalKeys>()
  const waiting = found.filter((entry) => !entry.keys)
  for (const entry of [
    ...waiting.filter((e) => e.hasTasks),
    ...waiting.filter((e) => !e.hasTasks)
  ]) {
    const prefix = defaultPrefix(entry.repo.displayName, taken)
    taken.add(prefix)
    defaults.set(entry.repo.id, { prefix, old: [] })
  }
  const result = new Map<string, LocalKeys>()
  const changes: Record<string, LocalKeys> = {}
  const files: Promise<void>[] = []
  for (const entry of found) {
    const keys = entry.keys ?? defaults.get(entry.repo.id) ?? { prefix: OLD_LOCAL_PREFIX, old: [] }
    result.set(entry.repo.id, keys)
    if (!sameKeys(config.localKeys[entry.repo.id], keys)) {
      changes[entry.repo.id] = keys
    }
    files.push(syncProjectFile(entry.place, keys, entry.onFile).catch(() => undefined))
  }
  if (Object.keys(changes).length) {
    await saveLocalKeys(changes)
  }
  await Promise.all(files)
  return result
}

const withRepo = (repo: Repo, repos: readonly Repo[]): readonly Repo[] =>
  repos.some((r) => r.id === repo.id) ? repos : [...repos, repo]

/** One project's keys; `repos` is every project, to keep a new default unique. */
export async function localKeysFor(repo: Repo, repos: readonly Repo[]): Promise<LocalKeys> {
  // Most calls find the keys saved: no need to look at every project.
  const config = await readTrackersConfig()
  const saved = config.localKeys[repo.id]
  if (saved) {
    const place = await placeFor(repo, config)
    const onFile = place.kind === 'repo' ? await readProjectFile(place.dir) : null
    if (!onFile || sameKeys(saved, onFile)) {
      await syncProjectFile(place, saved, onFile).catch(() => undefined)
      return saved
    }
  }
  const keys = (await localKeysOf(withRepo(repo, repos))).get(repo.id)
  if (!keys) {
    throw new TrackerUserError('That project is not in Orca on this host anymore.')
  }
  return keys
}

/**
 * Gives the project a new prefix. The one it had becomes an older prefix, so its keys keep
 * working. A prefix another project uses (now or before) is refused.
 */
export async function setLocalPrefix(
  repo: Repo,
  repos: readonly Repo[],
  text: string
): Promise<LocalKeys> {
  const problem = prefixProblem(text)
  if (problem) {
    throw new TrackerUserError(problem)
  }
  const prefix = text.trim().toUpperCase()
  const all = await localKeysOf(withRepo(repo, repos))
  const current = all.get(repo.id) ?? { prefix, old: [] }
  if (current.prefix === prefix) {
    return current
  }
  for (const other of repos) {
    const keys = all.get(other.id)
    if (other.id !== repo.id && keys && prefixesOf(keys).includes(prefix)) {
      throw new TrackerUserError(`${prefix} already names the tasks of ${other.displayName}.`)
    }
  }
  const keys: LocalKeys = {
    prefix,
    old: [current.prefix, ...current.old].filter((old) => old !== prefix)
  }
  await saveLocalKeys({ [repo.id]: keys })
  const place = await placeFor(repo, await readTrackersConfig())
  if (place.kind === 'repo') {
    await syncProjectFile(place, keys, await readProjectFile(place.dir))
  }
  return keys
}
