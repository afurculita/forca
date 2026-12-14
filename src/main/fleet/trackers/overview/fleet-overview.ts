// Forca fork: every Local task across projects, for the Tasks overview (fleet/plans/task-projects.md).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  RECENT_DONE_DAYS,
  type FleetOverview,
  type Progress
} from '../../../../shared/fleet/trackers/overview-types'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { trackerAdapter } from '../tracker-service'
import { listGoals } from '../goals/goal-store'

// One project's whole task list; Local search reads the file once, so this is one read.
const ALL = 100_000

function count(map: Record<string, Progress>, key: string, done: boolean): void {
  const entry = (map[key] ??= { done: 0, total: 0 })
  entry.total += 1
  if (done) {
    entry.done += 1
  }
}

export async function fleetOverview(listRepos: () => Repo[]): Promise<FleetOverview> {
  const local = await trackerAdapter('local', listRepos)
  const [sources, goals] = await Promise.all([local.sources(), listGoals()])
  const since = Date.now() - RECENT_DONE_DAYS * 24 * 60 * 60 * 1000
  const progress: FleetOverview['progress'] = { goals: {}, projects: {} }
  const tasks: FleetTaskSummary[] = []
  const projects: FleetOverview['projects'] = []
  for (const source of sources) {
    // A project whose tasks can't be read is skipped, not fatal to the whole overview.
    const page = await local.search({ sourceId: source.id, limit: ALL }).catch(() => null)
    if (!page || page.tasks.length === 0) {
      continue
    }
    projects.push({ id: source.id, label: source.label })
    for (const task of page.tasks) {
      const done = task.status?.category === 'done'
      count(progress.projects, source.id, done)
      if (task.planning?.goalId) {
        count(progress.goals, task.planning.goalId, done)
      }
      if (!done || Date.parse(task.updatedAt ?? '') >= since) {
        tasks.push(task)
      }
    }
  }
  return { tasks, goals, projects, progress }
}
