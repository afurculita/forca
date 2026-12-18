// Forca fork: a task given to `orca fleet-tasks` as a forca-task:/// link or a key like FOR-12
// (fleet/plans/work-tracking.md, phase B).
import { resolve, sep } from 'node:path'
import type { HandlerContext } from '../dispatch/dispatch'
import { getOptionalStringFlag } from '../arguments/flags'
import { RuntimeClientError } from '../runtime/connection/types'
import { refFromFleetTaskUri } from '../../shared/fleet/trackers/fleet-task-status-match'
import type { FleetTaskRef, FleetTrackersConfig } from '../../shared/fleet/trackers/tracker-types'
import { OLD_LOCAL_PREFIX, parseTaskKey, prefixesOf } from '../../shared/fleet/trackers/task-keys'
import type { Repo } from '../../shared/repository/repo-types'

/** The Orca project whose folder holds the command's working folder, deepest first. */
export async function projectOfCwd(context: HandlerContext): Promise<string | null> {
  if (context.client.isRemote) {
    return null
  }
  const cwd = resolve(context.cwd)
  const { result } = await context.client.call<{ repos: Repo[] }>('repo.list', {})
  const inside = result.repos
    .map((repo) => ({ id: repo.id, path: resolve(repo.path) }))
    .filter(({ path }) => cwd === path || cwd.startsWith(path + sep))
    .sort((a, b) => b.path.length - a.path.length)
  return inside[0]?.id ?? null
}

/**
 * A Local key resolves in `sourceId` (the task being created or changed), then `--source`,
 * then the project the command runs in.
 */
export async function resolveTaskArg(
  context: HandlerContext,
  value: string,
  flag: string,
  sourceId: string | null = null
): Promise<FleetTaskRef> {
  const text = value.trim()
  const ref = refFromFleetTaskUri(text)
  if (ref) {
    return ref
  }
  const key = parseTaskKey(text)
  if (!key) {
    throw new RuntimeClientError(
      'invalid_argument',
      `--${flag} takes a key like FOR-12 or a forca-task:/// link, not "${value}".`
    )
  }
  const given = sourceId ?? getOptionalStringFlag(context.flags, 'source') ?? null
  if (key.prefix !== OLD_LOCAL_PREFIX) {
    return {
      adapter: 'local',
      sourceId: await projectOfPrefix(context, key.prefix, given),
      id: key.id
    }
  }
  const source = given ?? (await projectOfCwd(context))
  if (!source) {
    throw new RuntimeClientError(
      'invalid_argument',
      `${text.toUpperCase()} is an old Local key; use the project's own key (like FOR-12), pass --source <projectId> (see \`orca fleet-tasks sources --tracker local\`) or run inside the project's folder.`
    )
  }
  return { adapter: 'local', sourceId: source, id: key.id }
}

/** The project whose tasks a prefix names (now or before); `given` wins when it is one of them. */
async function projectOfPrefix(
  context: HandlerContext,
  prefix: string,
  given: string | null
): Promise<string> {
  const { result } = await context.client.call<FleetTrackersConfig>('fleetTrackers.config')
  const owners = Object.entries(result.localKeys ?? {})
    .filter(([, keys]) => prefixesOf(keys).includes(prefix))
    .map(([repoId]) => repoId)
  if (given && owners.includes(given)) {
    return given
  }
  if (owners.length === 1) {
    return owners[0]
  }
  // Two clones of one repo can share a prefix: the one the command runs in wins.
  const cwd = owners.length > 1 ? await projectOfCwd(context) : null
  if (cwd && owners.includes(cwd)) {
    return cwd
  }
  throw new RuntimeClientError(
    'invalid_argument',
    owners.length
      ? `${prefix} names the tasks of more than one project. Pass --source <projectId>.`
      : `No project uses the key prefix ${prefix}. See \`orca fleet-tasks store --source <projectId>\`.`
  )
}
