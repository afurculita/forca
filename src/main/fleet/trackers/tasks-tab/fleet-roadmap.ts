// Forca fork: one project's Roadmap: its features as rows and its plans in columns, each plan with
// its phases (fleet/plans/tasks-redesign.md, "Roadmap").
import type { Repo } from '../../../../shared/repository/repo-types'
import { goalsOfProject } from '../../../../shared/fleet/trackers/goal-types'
import {
  byRoadmapOrder,
  roadmapPlan,
  type FleetRoadmap
} from '../../../../shared/fleet/trackers/roadmap-types'
import { fleetGoals, localProjects } from '../overview/fleet-overview'

export async function fleetRoadmap(
  listRepos: () => Repo[],
  projectId: string
): Promise<FleetRoadmap> {
  const [found, goals] = await Promise.all([
    localProjects(listRepos, projectId),
    fleetGoals(listRepos)
  ])
  const tasks = found.flatMap((project) => project.tasks)
  const own = goalsOfProject(goals, projectId)
  return {
    projectId,
    features: byRoadmapOrder(own.filter((goal) => goal.kind === 'feature')),
    plans: byRoadmapOrder(own.filter((goal) => goal.kind !== 'feature')).map((plan) =>
      roadmapPlan(
        plan,
        tasks.filter((task) => task.planning?.goalId === plan.id)
      )
    )
  }
}
