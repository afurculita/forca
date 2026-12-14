// Forca fork: every Local task across projects, for the Tasks overview (fleet/plans/task-projects.md).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  RECENT_DONE_DAYS,
  type FleetOverview,
  type FleetScope,
  type FleetScopeRef,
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

type ProjectTasks = { id: string; label: string; tasks: FleetTaskSummary[] }

/** Each project's whole Local task list; a project whose tasks can't be read is skipped. */
async function localProjects(
  listRepos: () => Repo[],
  only: string | null = null
): Promise<ProjectTasks[]> {
  const local = await trackerAdapter('local', listRepos)
  const projects: ProjectTasks[] = []
  for (const source of await local.sources()) {
    if (only !== null && source.id !== only) {
      continue
    }
    const page = await local.search({ sourceId: source.id, limit: ALL }).catch(() => null)
    if (page && page.tasks.length > 0) {
      projects.push({ id: source.id, label: source.label, tasks: page.tasks })
    }
  }
  return projects
}

export async function fleetOverview(listRepos: () => Repo[]): Promise<FleetOverview> {
  const [found, goals] = await Promise.all([localProjects(listRepos), listGoals()])
  const since = Date.now() - RECENT_DONE_DAYS * 24 * 60 * 60 * 1000
  const progress: FleetOverview['progress'] = { goals: {}, projects: {} }
  const tasks: FleetTaskSummary[] = []
  for (const project of found) {
    for (const task of project.tasks) {
      const done = task.status?.category === 'done'
      count(progress.projects, project.id, done)
      if (task.planning?.goalId) {
        count(progress.goals, task.planning.goalId, done)
      }
      if (!done || Date.parse(task.updatedAt ?? '') >= since) {
        tasks.push(task)
      }
    }
  }
  const projects = found.map(({ id, label }) => ({ id, label }))
  return { tasks, goals, projects, progress }
}

/** Every task in one goal (across projects) or one project, done ones too. */
export async function fleetScope(
  listRepos: () => Repo[],
  scope: FleetScopeRef
): Promise<FleetScope> {
  const only = scope.kind === 'project' ? scope.id : null
  const [found, goals] = await Promise.all([localProjects(listRepos, only), listGoals()])
  const tasks = found
    .flatMap((project) => project.tasks)
    .filter((task) => scope.kind === 'project' || task.planning?.goalId === scope.id)
  const projects = found.map(({ id, label }) => ({ id, label }))
  return { tasks, goals, projects }
}
