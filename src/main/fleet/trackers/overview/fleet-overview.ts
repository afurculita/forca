// Forca fork: every Local task across projects, for the Tasks overview (fleet/plans/task-projects.md).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  RECENT_DONE_DAYS,
  type ChatWork,
  type FleetOverview,
  type FleetScope,
  type FleetScopeRef,
  type Progress
} from '../../../../shared/fleet/trackers/overview-types'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { trackerAdapter } from '../tracker-service'
import {
  assignGoalProjects,
  goalsNeedProjects,
  listGoals,
  settleGoalFolders
} from '../goals/goal-store'
import { featureGoalIds, type FleetGoal } from '../../../../shared/fleet/trackers/goal-types'
import { workProgressText } from '../../../../shared/fleet/trackers/work-kinds'
import {
  chatCurrentTask,
  chatLinkedTask,
  phasePlace
} from '../../../../shared/fleet/trackers/chat-goal-tasks'
import { rememberChatTaskRepos } from '../chat-task-repos'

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
export async function localProjects(
  listRepos: () => Repo[],
  only: string | null = null
): Promise<ProjectTasks[]> {
  rememberChatTaskRepos(listRepos)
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

/**
 * Goals from before projects get theirs once, from where their tasks sit
 * (fleet/plans/task-keys-features.md, phase 2). `found` is every project's tasks, when loaded.
 */
async function goalsWithProjects(
  listRepos: () => Repo[],
  found: ProjectTasks[] | null = null
): Promise<FleetGoal[]> {
  if (await goalsNeedProjects()) {
    const projectsOf = new Map<string, Set<string>>()
    for (const project of found ?? (await localProjects(listRepos))) {
      for (const task of project.tasks) {
        const goalId = task.planning?.goalId
        if (goalId) {
          projectsOf.set(goalId, (projectsOf.get(goalId) ?? new Set()).add(project.id))
        }
      }
    }
    const moved = await assignGoalProjects(listRepos, projectsOf)
    console.log(`[fleet-trackers] gave ${moved} goals their project`)
  }
  const saved = await settleGoalFolders(listRepos)
  if (saved) {
    console.log(`[fleet-trackers] moved ${saved} goals into their project's task folder`)
  }
  return listGoals(listRepos)
}

/** Every goal, each with its project (given once to goals from before projects). */
export const fleetGoals = (listRepos: () => Repo[]) => goalsWithProjects(listRepos)

export async function fleetOverview(listRepos: () => Repo[]): Promise<FleetOverview> {
  const found = await localProjects(listRepos)
  const goals = await goalsWithProjects(listRepos, found)
  const featureOf = new Map(goals.map((goal) => [goal.id, goal.featureId]))
  const since = Date.now() - RECENT_DONE_DAYS * 24 * 60 * 60 * 1000
  const progress: FleetOverview['progress'] = { goals: {}, projects: {} }
  const tasks: FleetTaskSummary[] = []
  for (const project of found) {
    for (const task of project.tasks) {
      const done = task.status?.category === 'done'
      count(progress.projects, project.id, done)
      const goalId = task.planning?.goalId
      if (goalId) {
        count(progress.goals, goalId, done)
        // A plan's tasks count toward its feature too.
        const featureId = featureOf.get(goalId)
        if (featureId) {
          count(progress.goals, featureId, done)
        }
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
  const found = await localProjects(listRepos, only)
  const goals = await goalsWithProjects(listRepos, only === null ? found : null)
  // A feature's page holds its own tasks and its plans' tasks.
  const inScope = new Set(scope.kind === 'goal' ? featureGoalIds(goals, scope.id) : [])
  const tasks = found
    .flatMap((project) => project.tasks)
    .filter((task) => scope.kind === 'project' || inScope.has(task.planning?.goalId ?? ''))
  const projects = found.map(({ id, label }) => ({ id, label }))
  return { tasks, goals, projects }
}

/** A chat's recap shows a few goals at most. */
const CHAT_GOALS = 3

/**
 * The goals a chat worked on: those holding a task the chat made or changed, the most recently
 * changed first, each with its whole progress (fleet/plans/work-tracking.md, phase C).
 */
export async function fleetChatWork(listRepos: () => Repo[], chatId: string): Promise<ChatWork> {
  const found = await localProjects(listRepos)
  const goals = await goalsWithProjects(listRepos, found)
  const tasks = found.flatMap((project) => project.tasks)
  const latest = new Map<string, string>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId && task.planning?.chats.includes(chatId)) {
      const at = task.updatedAt ?? ''
      const before = latest.get(goalId) ?? ''
      latest.set(goalId, at > before ? at : before)
    }
  }
  const linked = chatLinkedTask(tasks, chatId)
  return {
    current: chatCurrentTask(tasks, chatId),
    bar: linked ? { task: linked, phase: phasePlace(linked, tasks) } : null,
    goals: goals
      .filter((goal) => latest.has(goal.id))
      .sort((a, b) => (latest.get(b.id) ?? '').localeCompare(latest.get(a.id) ?? ''))
      .slice(0, CHAT_GOALS)
      .map((goal) => {
        const own = tasks.filter((task) => task.planning?.goalId === goal.id)
        const done = own.filter((task) => task.status?.category === 'done').length
        return {
          goal,
          progress: { done, total: own.length },
          line: workProgressText(own),
          current: chatCurrentTask(own, chatId)
        }
      })
  }
}
