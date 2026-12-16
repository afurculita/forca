// Forca fork: goals, saved in ~/.orca/fleet-trackers/goals.json (fleet/plans/task-projects.md).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFileAtomic } from '../atomic-write'
import { fleetTrackersDir } from '../tracker-config-store'
import { TrackerUserError } from '../tracker-adapter'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  GOAL_APPROVALS,
  GOAL_COLORS,
  type FleetGoal,
  type FleetGoalInput
} from '../../../../shared/fleet/trackers/goal-types'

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
    createdAt: text(raw.createdAt) ?? epoch,
    updatedAt: text(raw.updatedAt) ?? text(raw.createdAt) ?? epoch
  }
}

export async function listGoals(): Promise<FleetGoal[]> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(goalsPath(), 'utf8'))
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null
    if (code === 'ENOENT') {
      return []
    }
    throw new TrackerUserError(`Could not read ${goalsPath()}: ${String(error)}`)
  }
  const goals = jsonRecord(raw)?.goals
  return Array.isArray(goals)
    ? goals.map(normalizeGoal).filter((goal): goal is FleetGoal => goal !== null)
    : []
}

// One change at a time, so two quick edits never overwrite each other.
let queue: Promise<unknown> = Promise.resolve()
function serialized<T>(run: () => Promise<T>): Promise<T> {
  const next = queue.then(run, run)
  queue = next.catch(() => undefined)
  return next
}

async function writeGoals(goals: FleetGoal[]): Promise<void> {
  await writeFileAtomic(goalsPath(), `${JSON.stringify({ version: 1, goals }, null, 2)}\n`)
}

export function saveGoal(input: FleetGoalInput): Promise<FleetGoal> {
  return serialized(async () => {
    const goals = await listGoals()
    const now = new Date().toISOString()
    const existing = input.id ? goals.find((goal) => goal.id === input.id) : undefined
    if (input.id && !existing) {
      throw new TrackerUserError('That goal no longer exists.')
    }
    const name = input.name?.trim() ?? existing?.name
    if (!name) {
      throw new TrackerUserError('A goal needs a name.')
    }
    const approval = input.approval ?? existing?.approval ?? 'approved'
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
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    }
    await writeGoals(
      existing ? goals.map((g) => (g.id === saved.id ? saved : g)) : [...goals, saved]
    )
    return saved
  })
}

/** Tasks keep the id; they show "Unknown goal" until a goal with that id exists again. */
export function removeGoal(id: string): Promise<{ ok: true }> {
  return serialized(async () => {
    const goals = await listGoals()
    await writeGoals(goals.filter((goal) => goal.id !== id))
    return { ok: true as const }
  })
}
