// Forca fork: goals, saved in ~/.orca/fleet-trackers/goals.json (fleet/plans/task-projects.md).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFileAtomic } from '../atomic-write'
import { fleetTrackersDir } from '../tracker-config-store'
import { TrackerUserError } from '../tracker-adapter'
import { agentApprovalProblem } from './goal-approval-guard'
import { addGoalLogNotes, normalizeGoalLog, type GoalLogNote } from './goal-log'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  GOAL_APPROVALS,
  GOAL_COLORS,
  GOAL_KINDS,
  type FleetGoal,
  type FleetGoalInput,
  type GoalLogEntry
} from '../../../../shared/fleet/trackers/goal-types'

/**
 * Version 2 files have goals with projects (fleet/plans/task-keys-features.md, phase 2). Goals
 * read from version 1 get their project once, from their tasks (`assignGoalProjects`).
 */
const VERSION = 2

const goalsPath = () => join(fleetTrackersDir(), 'goals.json')

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

/** Reads one goal from the file, which people may edit by hand. */
function normalizeGoal(value: unknown): FleetGoal | null {
  const raw = jsonRecord(value)
  const id = text(raw?.id)
  const name = text(raw?.name)
  if (!raw || !id || !name) {
    return null
  }
  const epoch = new Date(0).toISOString()
  const color = text(raw.color)
  const targetDate = text(raw.targetDate)
  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description : '',
    color: GOAL_COLORS.find((known) => known === color) ?? null,
    targetDate: targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : null,
    done: raw.done === true,
    approval: GOAL_APPROVALS.find((known) => known === raw.approval) ?? 'approved',
    planChat: text(raw.planChat),
    sentBack: text(raw.sentBack),
    kind: GOAL_KINDS.find((known) => known === raw.kind) ?? 'plan',
    projectId: text(raw.projectId),
    featureId: raw.kind === 'feature' ? null : text(raw.featureId),
    log: normalizeGoalLog(raw.log),
    createdAt: text(raw.createdAt) ?? epoch,
    updatedAt: text(raw.updatedAt) ?? text(raw.createdAt) ?? epoch
  }
}

type GoalsFile = { version: number; goals: FleetGoal[] }

async function readGoalsFile(): Promise<GoalsFile> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(goalsPath(), 'utf8'))
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null
    if (code === 'ENOENT') {
      return { version: VERSION, goals: [] }
    }
    throw new TrackerUserError(`Could not read ${goalsPath()}: ${String(error)}`)
  }
  const file = jsonRecord(raw)
  const goals = file?.goals
  return {
    version: typeof file?.version === 'number' ? file.version : 1,
    goals: Array.isArray(goals)
      ? goals.map(normalizeGoal).filter((goal): goal is FleetGoal => goal !== null)
      : []
  }
}

export async function listGoals(): Promise<FleetGoal[]> {
  return (await readGoalsFile()).goals
}

/** True while goals from before projects still wait for theirs. */
export async function goalsNeedProjects(): Promise<boolean> {
  const file = await readGoalsFile()
  return file.version < VERSION && file.goals.length > 0
}

// One change at a time, so two quick edits never overwrite each other.
let queue: Promise<unknown> = Promise.resolve()
function serialized<T>(run: () => Promise<T>): Promise<T> {
  const next = queue.then(run, run)
  queue = next.catch(() => undefined)
  return next
}

async function writeGoals(goals: FleetGoal[], version?: number): Promise<void> {
  const kept = version ?? (await readGoalsFile()).version
  const body = { version: kept, goals }
  await writeFileAtomic(goalsPath(), `${JSON.stringify(body, null, 2)}\n`)
}

/**
 * Gives each goal from before projects the one project all its tasks sit in. A goal with tasks
 * in several projects, or none, stays for every project. Runs once; returns how many moved.
 */
export function assignGoalProjects(projectsOf: Map<string, Set<string>>): Promise<number> {
  return serialized(async () => {
    const file = await readGoalsFile()
    if (file.version >= VERSION) {
      return 0
    }
    let moved = 0
    const goals = file.goals.map((goal) => {
      const projects = [...(projectsOf.get(goal.id) ?? [])]
      if (goal.projectId || projects.length !== 1) {
        return goal
      }
      moved += 1
      return { ...goal, projectId: projects[0] }
    })
    await writeGoals(goals, VERSION)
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
  input: FleetGoalInput,
  options: { byPerson?: boolean } = {}
): Promise<FleetGoal> {
  return serialized(async () => {
    const goals = await listGoals()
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
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    }
    checkPlace(
      saved,
      goals.filter((goal) => goal.id !== saved.id)
    )
    await writeGoals(
      existing ? goals.map((g) => (g.id === saved.id ? saved : g)) : [...goals, saved]
    )
    return saved
  })
}

/**
 * Tasks keep the id; they show "Unknown goal" until a goal with that id exists again. Plans in a
 * removed feature stay, with no feature.
 */
export function removeGoal(id: string): Promise<{ ok: true }> {
  return serialized(async () => {
    const goals = await listGoals()
    await writeGoals(
      goals
        .filter((goal) => goal.id !== id)
        .map((goal) => (goal.featureId === id ? { ...goal, featureId: null } : goal))
    )
    return { ok: true as const }
  })
}

/** Adds notes to a goal's log (`orca fleet-tasks goals log add`, the goal page, an import). */
export function addGoalLog(
  id: string,
  notes: readonly GoalLogNote[]
): Promise<{ goal: FleetGoal; added: GoalLogEntry[] }> {
  return serialized(async () => {
    const goals = await listGoals()
    const existing = goals.find((goal) => goal.id === id)
    if (!existing) {
      throw new TrackerUserError('That goal no longer exists.')
    }
    const changed = addGoalLogNotes(existing, notes, new Date().toISOString())
    if (changed.added.length) {
      await writeGoals(goals.map((goal) => (goal.id === id ? changed.goal : goal)))
    }
    return changed
  })
}
