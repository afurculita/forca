// Forca fork: a task given to `orca fleet-tasks` as a forca-task:/// link or a key like LOCAL-12
// (fleet/plans/work-tracking.md, phase B).
import { resolve, sep } from 'node:path'
import type { HandlerContext } from '../dispatch/dispatch'
import { getOptionalStringFlag } from '../arguments/flags'
import { RuntimeClientError } from '../runtime/connection/types'
import { refFromFleetTaskUri } from '../../shared/fleet/trackers/fleet-task-status-match'
import type { FleetTaskRef } from '../../shared/fleet/trackers/tracker-types'
import type { Repo } from '../../shared/repository/repo-types'

const LOCAL_KEY = /^LOCAL-(\d+)$/i

/** The Orca project whose folder holds the command's working folder, deepest first. */
async function projectOfCwd(context: HandlerContext): Promise<string | null> {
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
  const key = LOCAL_KEY.exec(text)
  if (!key) {
    throw new RuntimeClientError(
      'invalid_argument',
      `--${flag} takes a key like LOCAL-12 or a forca-task:/// link, not "${value}".`
    )
  }
  const source =
    sourceId ?? getOptionalStringFlag(context.flags, 'source') ?? (await projectOfCwd(context))
  if (!source) {
    throw new RuntimeClientError(
      'invalid_argument',
      `${text.toUpperCase()} is a Local key; pass --source <projectId> (see \`orca fleet-tasks sources --tracker local\`) or run inside the project's folder.`
    )
  }
  return { adapter: 'local', sourceId: source, id: key[1] }
}
