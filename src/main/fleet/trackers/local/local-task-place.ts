// Forca fork: where a project's Local tasks live: the app data folder, or Markdown files in a
// folder the user picks (by default `.orca/tasks` in the repo) so git can track them.
import { access } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  type FleetTrackersConfig
} from '../../../../shared/fleet/trackers/tracker-types'
import { getRepoRoutingConnectionId } from '../../../../shared/execution-host/execution-host'
import {
  appDataTaskFile,
  appDataTaskStore,
  folderTaskStore,
  type LocalTaskStore
} from './local-task-stores'

export type LocalTaskPlace =
  | { kind: 'app' }
  /** `folder` as saved (relative to the project when inside it); `dir` is the full path. */
  | { kind: 'repo'; folder: string; dir: string }

/** Only a repo whose files live on this host can keep tasks in a folder. */
export function canUseRepoStore(repo: Repo): boolean {
  return !getRepoRoutingConnectionId(repo)
}

/** A folder as typed or saved: `~/x`, absolute, or relative to the project folder. */
export function taskFolderPath(repo: Pick<Repo, 'path'>, folder: string): string {
  const text = folder.trim()
  if (text === '~' || text.startsWith('~/')) {
    return join(homedir(), text.slice(1))
  }
  return isAbsolute(text) ? resolve(text) : resolve(repo.path, text)
}

/** The folder to save: relative to the project when it is inside it, else the full path. */
export function savedTaskFolder(repo: Pick<Repo, 'path'>, dir: string): string {
  const root = resolve(repo.path)
  return dir.startsWith(root + sep) ? relative(root, dir).split(sep).join('/') : dir
}

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false
  )

/**
 * Where the project's tasks live. With no choice saved, a project on this host keeps them in its
 * own folder (`.orca/tasks`), so git can track them; one that already kept tasks in the app data
 * folder (before folders were the default) stays there, so its tasks never drop out of sight.
 */
export async function placeFor(repo: Repo, config: FleetTrackersConfig): Promise<LocalTaskPlace> {
  if (!canUseRepoStore(repo)) {
    return { kind: 'app' }
  }
  const kind =
    config.localStores[repo.id] ?? ((await exists(appDataTaskFile(repo.id))) ? 'app' : 'repo')
  if (kind === 'app') {
    return { kind: 'app' }
  }
  const folder = config.localFolders[repo.id] ?? DEFAULT_LOCAL_TASK_FOLDER
  return { kind: 'repo', folder, dir: taskFolderPath(repo, folder) }
}

export function storeAt(repo: Pick<Repo, 'id'>, place: LocalTaskPlace): LocalTaskStore {
  return place.kind === 'repo' ? folderTaskStore(place.dir) : appDataTaskStore(repo.id)
}

/** How the place shows in source lists. */
export function placeLabel(place: LocalTaskPlace): string {
  return place.kind === 'repo' ? `Folder (${place.folder})` : 'App data'
}
