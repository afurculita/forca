// Forca fork: switching where a project's Local tasks live, taking its tasks along
// (fleet/plans/task-trackers.md).
import { open, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  type LocalStoreKind,
  type LocalStoreMove
} from '../../../../shared/fleet/trackers/tracker-types'
import { TrackerUserError } from '../tracker-adapter'
import { readTrackersConfig, setLocalStoreKind } from '../tracker-config-store'
import { localTaskIdFromFileName } from './local-task-markdown'
import { moveProjectGoals } from '../goals/goal-store'
import {
  canUseRepoStore,
  placeFor,
  savedTaskFolder,
  storeAt,
  taskFolderPath,
  type LocalTaskPlace
} from './local-task-place'

async function startsWithFrontMatter(file: string): Promise<boolean> {
  const handle = await open(file, 'r')
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(4), 0, 4, 0)
    return buffer.subarray(0, bytesRead).toString('utf8').startsWith('---')
  } finally {
    await handle.close()
  }
}

/**
 * Files named like tasks (`12-name.md`) are read as tasks, so a folder of other numbered notes
 * (`01-intro.md`) would turn them into tasks. Such a folder is refused.
 */
async function assertOnlyTaskFiles(dir: string): Promise<void> {
  let names: string[]
  try {
    names = await readdir(dir)
  } catch {
    return // Not there yet: the first task makes it.
  }
  for (const name of names) {
    if (localTaskIdFromFileName(name) !== null && !(await startsWithFrontMatter(join(dir, name)))) {
      throw new TrackerUserError(
        `${dir} has other Markdown files named like tasks (${name}). Pick an empty folder, or one only for tasks.`
      )
    }
  }
}

async function newPlace(
  repo: Repo,
  repos: readonly Repo[],
  kind: LocalStoreKind,
  folder: string | null
): Promise<LocalTaskPlace> {
  if (kind === 'app') {
    return { kind: 'app' }
  }
  if (!canUseRepoStore(repo)) {
    throw new TrackerUserError('Tasks can live in a folder only when the project is on this host.')
  }
  const dir = taskFolderPath(repo, folder?.trim() || DEFAULT_LOCAL_TASK_FOLDER)
  if (dir === resolve(repo.path)) {
    throw new TrackerUserError('Pick a folder for tasks only, not the project folder itself.')
  }
  const config = await readTrackersConfig()
  let sharing: Repo | null = null
  for (const other of repos) {
    const place = other.id !== repo.id ? await placeFor(other, config) : null
    if (place?.kind === 'repo' && place.dir === dir) {
      sharing = other
      break
    }
  }
  if (sharing) {
    throw new TrackerUserError(
      `${sharing.displayName} keeps its tasks in that folder already. Each project needs its own.`
    )
  }
  await assertOnlyTaskFiles(dir)
  return { kind: 'repo', folder: savedTaskFolder(repo, dir), dir }
}

const samePlace = (a: LocalTaskPlace, b: LocalTaskPlace) =>
  a.kind === b.kind && (a.kind === 'app' || (b.kind === 'repo' && a.dir === b.dir))

/**
 * Points the project at the new place. Its tasks move along when the new place has none; when
 * it already has tasks (a folder cloned with the repo, say), both sets stay where they are, and
 * switching back shows the old ones again. Nothing is ever overwritten. Its goals follow the
 * same rule (goal-store.ts `moveProjectGoals`).
 */
export async function changeLocalStore(
  repo: Repo,
  repos: readonly Repo[],
  kind: LocalStoreKind,
  folder: string | null
): Promise<LocalStoreMove> {
  const from = await placeFor(repo, await readTrackersConfig())
  const to = await newPlace(repo, repos, kind, folder)
  const savedFolder = to.kind === 'repo' ? to.folder : null
  const found = (await storeAt(repo, to).list()).length
  let moved = 0
  let leftBehind = 0
  if (!samePlace(from, to)) {
    const tasks = await storeAt(repo, from).list()
    if (tasks.length && !found) {
      // Write the new place first, so a failure part way never loses a task.
      await storeAt(repo, to).write(() => ({ save: tasks, result: null }))
      await storeAt(repo, from).write(() => ({ remove: tasks.map((t) => t.id), result: null }))
      moved = tasks.length
    } else {
      leftBehind = tasks.length
    }
    await moveProjectGoals(repo.id, from, to)
  }
  await setLocalStoreKind(repo.id, kind, savedFolder)
  return { moved, leftBehind, found, folder: savedFolder }
}
