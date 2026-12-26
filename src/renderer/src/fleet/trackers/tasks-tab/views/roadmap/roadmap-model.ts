// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Roadmap"): how the Roadmap's board and list
// group, filter, sort and spell out the project's plans.
import type { FleetGoal, GoalHorizon } from '../../../../../../../shared/fleet/trackers/goal-types'
import { isDraftGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type {
  FleetRoadmap,
  RoadmapColumn,
  RoadmapPhase,
  RoadmapPlan
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type {
  FleetTaskSummary,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask, workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { phaseState, type PhaseState } from '../../ui/task-glyphs'

export const HORIZON_COLUMNS = ['now', 'next', 'later'] as const satisfies readonly GoalHorizon[]
export const ROADMAP_COLUMNS = [...HORIZON_COLUMNS, 'done'] as const satisfies RoadmapColumn[]

export type BoardFilter = 'all' | 'decisions' | 'drafts'
export type ListFilter = 'open' | 'done' | 'drafts'

/** What a plan's card flags: open decisions and checks, and how many tasks it holds. */
export type PlanSignals = { decisions: number; checks: number; tasks: number }

const NO_SIGNALS: PlanSignals = { decisions: 0, checks: 0, tasks: 0 }

export function planSignals(tasks: readonly FleetTaskSummary[]): Map<string, PlanSignals> {
  const byGoal = new Map<string, PlanSignals>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (!goalId) {
      continue
    }
    const entry = byGoal.get(goalId) ?? { ...NO_SIGNALS }
    entry.tasks += 1
    const open = isOpenTask(task)
    const kind = workKind(task)
    if (open && kind === 'decision') {
      entry.decisions += 1
    } else if (open && kind === 'verify') {
      entry.checks += 1
    }
    byGoal.set(goalId, entry)
  }
  return byGoal
}

export const signalsOf = (signals: Map<string, PlanSignals>, goalId: string): PlanSignals =>
  signals.get(goalId) ?? NO_SIGNALS

/** One Roadmap row: a feature, or none for the plans that have no known feature. */
export type RoadmapRow = { key: string; feature: FleetGoal | null; plans: RoadmapPlan[] }

export const NO_FEATURE_ROW = 'no-feature'

/** Features in their order, then "No feature" when some plan has none. */
export function roadmapRows(roadmap: FleetRoadmap): RoadmapRow[] {
  const known = new Set(roadmap.features.map((feature) => feature.id))
  const rows: RoadmapRow[] = roadmap.features.map((feature) => ({
    key: feature.id,
    feature,
    plans: roadmap.plans.filter((plan) => plan.goal.featureId === feature.id)
  }))
  const loose = roadmap.plans.filter(
    (plan) => !plan.goal.featureId || !known.has(plan.goal.featureId)
  )
  return loose.length ? [...rows, { key: NO_FEATURE_ROW, feature: null, plans: loose }] : rows
}

export function boardShows(
  plan: RoadmapPlan,
  filter: BoardFilter,
  signals: Map<string, PlanSignals>
): boolean {
  if (filter === 'decisions') {
    return signalsOf(signals, plan.goal.id).decisions > 0
  }
  if (filter === 'drafts') {
    return isDraftGoal(plan.goal) && plan.column !== 'done'
  }
  return true
}

export function listShows(plan: RoadmapPlan, filter: ListFilter): boolean {
  if (filter === 'done') {
    return plan.column === 'done'
  }
  if (filter === 'drafts') {
    return isDraftGoal(plan.goal) && plan.column !== 'done'
  }
  return plan.column !== 'done'
}

const COLUMN_RANK: Record<RoadmapColumn, number> = { now: 0, next: 1, later: 2, done: 3 }

/** By horizon, then their Roadmap order (the server's, kept by the stable sort). */
export function byHorizon(plans: readonly RoadmapPlan[]): RoadmapPlan[] {
  return [...plans].sort((a, b) => COLUMN_RANK[a.column] - COLUMN_RANK[b.column])
}

/** A phase's block, with review told apart from running when the full task is known. */
export function roadmapPhaseState(
  phase: RoadmapPhase,
  statusByKey: Map<string, TaskStatus | null>
): PhaseState {
  const status = statusByKey.get(phase.key)
  if (status) {
    return phaseState(status)
  }
  return phase.category ? phaseState({ id: '', category: phase.category }) : 'todo'
}

export function statusesByKey(tasks: readonly FleetTaskSummary[]): Map<string, TaskStatus | null> {
  return new Map(tasks.map((task) => [task.key, task.status]))
}

const PHASE_PREFIX = /^.*?\bphase\s+\d+\s*[:\-–—]\s*/i

/** "Tasks redesign phase 2: Tasks tab" reads "Tasks tab". */
export function phaseName(title: string): string {
  return title.replace(PHASE_PREFIX, '').trim() || title
}

export type PhaseStep =
  | { kind: 'done-run'; from: number; to: number }
  | { kind: 'phase'; number: number; name: string; state: PhaseState; key: string }

/** Runs this long or longer of done phases fold into "✓ 1–6". */
const FOLD_RUN = 3

export function phaseSteps(phases: readonly PhaseState[], names: readonly string[]): PhaseStep[] {
  const steps: PhaseStep[] = []
  let index = 0
  while (index < phases.length) {
    let end = index
    while (end < phases.length && phases[end] === 'done') {
      end += 1
    }
    if (end - index >= FOLD_RUN) {
      steps.push({ kind: 'done-run', from: index + 1, to: end })
      index = end
      continue
    }
    steps.push({
      kind: 'phase',
      number: index + 1,
      name: names[index] ?? '',
      state: phases[index],
      key: String(index)
    })
    index += 1
  }
  return steps
}

/**
 * Where a dropped plan lands: the target cell's plans renumbered 0..n-1 with the plan at `index`.
 * Only plans whose order changes are returned.
 */
export function dropOrders(
  cell: readonly RoadmapPlan[],
  movedId: string,
  index: number
): { id: string; order: number }[] {
  const rest = cell.filter((plan) => plan.goal.id !== movedId).map((plan) => plan.goal)
  const at = Math.max(0, Math.min(index, rest.length))
  const moved = { id: movedId, order: undefined as number | undefined }
  const next = [...rest.slice(0, at), moved, ...rest.slice(at)]
  return next
    .map((goal, order) => ({ id: goal.id, order, was: goal.order }))
    .filter((entry) => entry.id === movedId || entry.was !== entry.order)
    .map(({ id, order }) => ({ id, order }))
}

/** The Roadmap after a plan moved, before the host answers. */
export function movedRoadmap(
  roadmap: FleetRoadmap,
  moves: readonly { id: string; order: number | null }[],
  moved: { id: string; horizon: GoalHorizon | null }
): FleetRoadmap {
  const orders = new Map(moves.map((move) => [move.id, move.order]))
  const plans = roadmap.plans.map((plan) => {
    const order = orders.get(plan.goal.id)
    const isMoved = plan.goal.id === moved.id
    if (order === undefined && !isMoved) {
      return plan
    }
    const goal: FleetGoal = {
      ...plan.goal,
      ...(order === undefined ? {} : { order: order ?? undefined }),
      ...(isMoved ? { horizon: moved.horizon ?? undefined } : {})
    }
    if (!isMoved || plan.column === 'done') {
      return { ...plan, goal }
    }
    return moved.horizon
      ? { ...plan, goal, column: moved.horizon, pinned: true }
      : { ...plan, goal, pinned: false }
  })
  const rank = (plan: RoadmapPlan) => plan.goal.order ?? Infinity
  return {
    ...roadmap,
    plans: [...plans].sort(
      (a, b) => rank(a) - rank(b) || a.goal.createdAt.localeCompare(b.goal.createdAt)
    )
  }
}
