// Forca fork: after Apply, one goal log line per goal whose tasks the call talked about
// (fleet/plans/calls.md, phase 3), so a plan's log shows the calls that moved it.
import type { Repo } from '../../../shared/repository/repo-types'
import type { CallItem } from '../../../shared/fleet/calls/call-items'
import { callLink } from '../../../shared/fleet/calls/call-notes'
import type { CallMeta } from '../../../shared/fleet/calls/call-types'
import { parseTaskKey } from '../../../shared/fleet/trackers/task-keys'
import { addGoalLog } from '../trackers/goals/goal-store'
import { author } from '../trackers/local/local-task-view'
import { trackerAdapter } from '../trackers/tracker-service'
import { CALL_TASK_TRACKER } from './call-project-context'

function callDay(meta: CallMeta): string {
  return (meta.startedAt ?? meta.importedAt).slice(0, 10)
}

/** Task keys per goal, for items that went to tasks; tasks outside any goal are skipped. */
async function keysByGoal(
  items: readonly CallItem[],
  repo: Repo,
  listRepos: () => Repo[]
): Promise<Map<string, string[]>> {
  const adapter = await trackerAdapter(CALL_TASK_TRACKER, listRepos)
  const byGoal = new Map<string, string[]>()
  for (const item of items) {
    const ref = item.applied?.ref
    if (!ref || (item.applied?.target !== 'comment' && item.applied?.target !== 'task')) {
      continue
    }
    const key = parseTaskKey(ref)
    const task = key ? await adapter.get(repo.id, key.id).catch(() => null) : null
    const goalId = task?.planning?.goalId
    if (goalId) {
      byGoal.set(goalId, [...(byGoal.get(goalId) ?? []), ref])
    }
  }
  return byGoal
}

/** Never fails Apply: the items already went out, the log line is a bonus. */
export async function logCallOnGoals(
  meta: CallMeta,
  items: readonly CallItem[],
  repo: Repo,
  listRepos: () => Repo[]
): Promise<number> {
  try {
    const byGoal = await keysByGoal(items, repo, listRepos)
    for (const [goalId, keys] of byGoal) {
      const body = `Call "${meta.title}" (${callDay(meta)}) touched ${[...new Set(keys)].join(', ')}. ${callLink(meta.id, null)}`
      await addGoalLog(listRepos, goalId, [{ body, author: author() }])
    }
    return byGoal.size
  } catch {
    return 0
  }
}
