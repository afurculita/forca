// Forca fork: goals: plans and features, their rules and their logs (fleet/plans/task-projects.md,
// fleet/plans/task-keys-features.md). goal-saving.ts decides where each one is saved.
import { randomUUID } from 'node:crypto'
import { TrackerUserError } from '../tracker-adapter'
import { agentApprovalProblem } from './goal-approval-guard'
import { addGoalLogNotes, type GoalLogNote } from './goal-log'
import { VERSION, readSnapshot, serialized, writeGoals, type ListRepos } from './goal-saving'
import type {
  FleetGoal,
  FleetGoalInput,
  GoalLogEntry
} from '../../../../shared/fleet/trackers/goal-types'

export {
  goalsNeedProjects,
  listGoals,
  moveProjectGoals,
  settleGoalFolders,
  type ListRepos
} from './goal-saving'

/**
 * Gives each goal from before projects the one project all its tasks sit in. A goal with tasks
 * in several projects, or none, stays for every project. Runs once; returns how many moved.
 */
export function assignGoalProjects(
  listRepos: ListRepos,
  projectsOf: Map<string, Set<string>>
): Promise<number> {
  return serialized(async () => {
    const snapshot = await readSnapshot(listRepos)
    if (snapshot.file.version >= VERSION) {
      return 0
    }
    let moved = 0
    const goals = snapshot.goals.map((goal) => {
      const projects = [...(projectsOf.get(goal.id) ?? [])]
      if (goal.projectId || projects.length !== 1) {
        return goal
      }
      moved += 1
      return { ...goal, projectId: projects[0] }
    })
    await writeGoals(snapshot, goals, VERSION)
    return moved
  })
}

/** Checks a goal's kind, project and feature against the other goals; throws a user error. */
function checkPlace(saved: FleetGoal, goals: readonly FleetGoal[]): void {
  if (saved.kind === 'feature') {
    const plans = goals.filter((goal) => goal.featureId === saved.id)
    const elsewhere = plans.filter((plan) => !sameProject(plan.projectId, saved.projectId))
    if (elsewhere.length && saved.projectId !== null) {
      throw new TrackerUserError(
        `Plans in another project build this feature (${elsewhere[0].name}). Move them out first.`
      )
    }
    return
  }
  if (goals.some((goal) => goal.featureId === saved.id)) {
    throw new TrackerUserError('Plans build this feature. Move them out before making it a plan.')
  }
  if (!saved.featureId) {
    return
  }
  const feature = goals.find((goal) => goal.id === saved.featureId)
  if (!feature || feature.kind !== 'feature') {
    throw new TrackerUserError('That feature does not exist.')
  }
  if (feature.projectId !== null && feature.projectId !== saved.projectId) {
    throw new TrackerUserError(`The feature "${feature.name}" belongs to another project.`)
  }
}

const sameProject = (plan: string | null, feature: string | null) =>
  feature === null || plan === feature

/** `byPerson: false`: an agent (the `orca` CLI) or plugin saves, so it may not approve a draft. */
export function saveGoal(
  listRepos: ListRepos,
  input: FleetGoalInput,
  options: { byPerson?: boolean } = {}
): Promise<FleetGoal> {
  return serialized(async () => {
    const snapshot = await readSnapshot(listRepos)
    const goals = snapshot.goals
    const now = new Date().toISOString()
    const existing = input.id ? goals.find((goal) => goal.id === input.id) : undefined
    if (input.id && !existing) {
      throw new TrackerUserError('That goal no longer exists.')
    }
    const refused = options.byPerson === false ? agentApprovalProblem(existing, input) : null
    if (refused) {
      throw new TrackerUserError(refused)
    }
    const name = input.name?.trim() ?? existing?.name
    if (!name) {
      throw new TrackerUserError('A goal needs a name.')
    }
    const kind = input.kind ?? existing?.kind ?? 'plan'
    // A feature is never a draft: only plans wait for approval.
    const approval =
      kind === 'feature' ? 'approved' : (input.approval ?? existing?.approval ?? 'approved')
    const horizon = input.horizon !== undefined ? input.horizon : existing?.horizon
    const order = input.order !== undefined ? input.order : existing?.order
    const saved: FleetGoal = {
      id: existing?.id ?? `g-${randomUUID().slice(0, 8)}`,
      name,
      description: input.description ?? existing?.description ?? '',
      color: input.color !== undefined ? input.color : (existing?.color ?? null),
      targetDate:
        input.targetDate !== undefined ? input.targetDate : (existing?.targetDate ?? null),
      done: input.done ?? existing?.done ?? false,
      approval,
      planChat: input.planChat !== undefined ? input.planChat : (existing?.planChat ?? null),
      // Approving answers the last send-back.
      sentBack:
        approval === 'approved'
          ? null
          : input.sentBack !== undefined
            ? input.sentBack
            : (existing?.sentBack ?? null),
      kind,
      projectId: input.projectId !== undefined ? input.projectId : (existing?.projectId ?? null),
      featureId:
        kind === 'feature'
          ? null
          : input.featureId !== undefined
            ? input.featureId
            : (existing?.featureId ?? null),
      log: existing?.log ?? [],
      // Null clears; unset fields stay out of the goal so older files keep their text.
      ...(horizon ? { horizon } : {}),
      ...(order !== null && order !== undefined ? { order } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    }
    checkPlace(
      saved,
      goals.filter((goal) => goal.id !== saved.id)
    )
    await writeGoals(
      snapshot,
      existing ? goals.map((g) => (g.id === saved.id ? saved : g)) : [...goals, saved]
    )
    return saved
  })
}

/**
 * Tasks keep the id; they show "Unknown goal" until a goal with that id exists again. Plans in a
 * removed feature stay, with no feature.
 */
export function removeGoal(listRepos: ListRepos, id: string): Promise<{ ok: true }> {
  return serialized(async () => {
    const snapshot = await readSnapshot(listRepos)
    await writeGoals(
      snapshot,
      snapshot.goals
        .filter((goal) => goal.id !== id)
        .map((goal) => (goal.featureId === id ? { ...goal, featureId: null } : goal))
    )
    return { ok: true as const }
  })
}

/** Adds notes to a goal's log (`orca fleet-tasks goals log add`, the goal page, an import). */
export function addGoalLog(
  listRepos: ListRepos,
  id: string,
  notes: readonly GoalLogNote[]
): Promise<{ goal: FleetGoal; added: GoalLogEntry[] }> {
  return serialized(async () => {
    const snapshot = await readSnapshot(listRepos)
    const goals = snapshot.goals
    const existing = goals.find((goal) => goal.id === id)
    if (!existing) {
      throw new TrackerUserError('That goal no longer exists.')
    }
    const changed = addGoalLogNotes(existing, notes, new Date().toISOString())
    if (changed.added.length) {
      await writeGoals(
        snapshot,
        goals.map((goal) => (goal.id === id ? changed.goal : goal))
      )
    }
    return changed
  })
}
