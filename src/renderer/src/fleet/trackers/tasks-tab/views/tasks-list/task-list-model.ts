// Forca fork: the Tasks view's list: the project's tasks filtered, then grouped by plan, status,
// feature or nothing, with Backlog kept apart in each group (fleet/plans/tasks-redesign.md, "Tasks").
import { isFeature, type FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import {
  byRoadmapOrder,
  orderedPhases
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import {
  isOpenTask,
  workKind,
  type WorkKind
} from '../../../../../../../shared/fleet/trackers/work-kinds'
import { WORK_KINDS } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { phaseState, statusId, type PhaseState } from '../../ui/task-glyphs'

export const TASK_SHOWS = ['open', 'done', 'all'] as const
export type TaskShow = (typeof TASK_SHOWS)[number]
export const TASK_GROUPINGS = ['plan', 'status', 'feature', 'none'] as const
export type TaskGrouping = (typeof TASK_GROUPINGS)[number]
/** A work kind, or `plain` for tasks with none. */
export type TaskKindFilter = WorkKind | 'plain'

export type TaskListFilter = {
  show: TaskShow
  kind: TaskKindFilter | null
  label: string | null
  group: TaskGrouping
}

export const DEFAULT_TASK_LIST_FILTER: TaskListFilter = {
  show: 'open',
  kind: null,
  label: null,
  group: 'plan'
}

export type TaskGroup = {
  id: string
  /** Null for the one group of "no grouping". */
  title: string | null
  /** A plan's feature, "no feature", or nothing. */
  sub: string | null
  goalId: string | null
  /** A plan's phases, all of them, whatever the filter. */
  phases: PhaseState[]
  open: number
  rows: FleetTaskSummary[]
  backlog: FleetTaskSummary[]
}

const STATUS_ORDER = ['doing', 'review', 'todo', 'backlog', 'done', 'wontdo'] as const
const STATUS_TITLE: Record<(typeof STATUS_ORDER)[number], string> = {
  doing: 'In progress',
  review: 'In review',
  todo: 'To do',
  backlog: 'Backlog',
  done: 'Done',
  wontdo: "Won't do"
}

const rank = (task: FleetTaskSummary): number => STATUS_ORDER.indexOf(statusId(task.status))

/** In progress first, then review, to do, done; the most recently changed first within each. */
const byWork = (a: FleetTaskSummary, b: FleetTaskSummary): number =>
  rank(a) - rank(b) || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

/** Labels other than the kind labels, for the Label filter. */
export function taskLabels(tasks: readonly FleetTaskSummary[]): string[] {
  const kinds = new Set<string>(WORK_KINDS)
  const labels = new Set<string>()
  for (const task of tasks) {
    for (const label of task.labels) {
      if (!kinds.has(label.toLowerCase())) {
        labels.add(label)
      }
    }
  }
  return [...labels].sort((a, b) => a.localeCompare(b))
}

function keep(task: FleetTaskSummary, filter: TaskListFilter, query: string): boolean {
  const open = isOpenTask(task)
  if ((filter.show === 'open' && !open) || (filter.show === 'done' && open)) {
    return false
  }
  if (filter.kind && (workKind(task) ?? 'plain') !== filter.kind) {
    return false
  }
  if (filter.label && !task.labels.includes(filter.label)) {
    return false
  }
  const text = query.trim().toLowerCase()
  return !text || task.title.toLowerCase().includes(text) || task.key.toLowerCase().includes(text)
}

const PHASE_NUMBER = /\bphase\s+(\d+)/i

/** The number a phase shows in its kind mark: from its title, else its place in its plan. */
export function phaseNumbers(tasks: readonly FleetTaskSummary[]): Map<string, number> {
  const numbers = new Map<string, number>()
  const byGoal = new Map<string, FleetTaskSummary[]>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId && workKind(task) === 'phase') {
      byGoal.set(goalId, [...(byGoal.get(goalId) ?? []), task])
    }
  }
  for (const own of byGoal.values()) {
    orderedPhases(own).forEach((task, index) => {
      const named = Number(PHASE_NUMBER.exec(task.title)?.[1])
      numbers.set(task.ref.id, Number.isFinite(named) && named > 0 ? named : index + 1)
    })
  }
  return numbers
}

export function taskGroups(
  tasks: readonly FleetTaskSummary[],
  goals: readonly FleetGoal[],
  filter: TaskListFilter,
  query: string
): TaskGroup[] {
  const kept = tasks.filter((task) => keep(task, filter, query))
  const goalById = new Map(goals.map((goal) => [goal.id, goal]))
  const group = (
    id: string,
    title: string | null,
    rows: FleetTaskSummary[],
    extra: Partial<Pick<TaskGroup, 'sub' | 'goalId' | 'phases'>> = {}
  ): TaskGroup => {
    const sorted = [...rows].sort(byWork)
    return {
      id,
      title,
      sub: extra.sub ?? null,
      goalId: extra.goalId ?? null,
      phases: extra.phases ?? [],
      open: rows.filter(isOpenTask).length,
      rows: sorted.filter((task) => statusId(task.status) !== 'backlog'),
      backlog: sorted.filter((task) => statusId(task.status) === 'backlog')
    }
  }
  const nonEmpty = (list: TaskGroup[]) =>
    list.filter((entry) => entry.rows.length + entry.backlog.length > 0)

  if (filter.group === 'none') {
    return nonEmpty([group('all', null, kept)])
  }
  if (filter.group === 'status') {
    return nonEmpty(
      STATUS_ORDER.map((status) =>
        group(
          `status:${status}`,
          STATUS_TITLE[status],
          kept.filter((task) => statusId(task.status) === status)
        )
      )
    )
  }
  if (filter.group === 'feature') {
    const featureOf = (task: FleetTaskSummary): string | null => {
      const goal = goalById.get(task.planning?.goalId ?? '')
      if (!goal) {
        return null
      }
      return isFeature(goal) ? goal.id : goal.featureId
    }
    const features = byRoadmapOrder(goals.filter(isFeature))
    return nonEmpty([
      ...features.map((feature) =>
        group(
          `feature:${feature.id}`,
          feature.name,
          kept.filter((task) => featureOf(task) === feature.id)
        )
      ),
      group(
        'feature:none',
        'No feature',
        kept.filter((task) => {
          const id = featureOf(task)
          return !id || !goalById.has(id)
        })
      )
    ])
  }
  const all = new Map<string, FleetTaskSummary[]>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId) {
      all.set(goalId, [...(all.get(goalId) ?? []), task])
    }
  }
  const plans = byRoadmapOrder(goals.filter((goal) => all.has(goal.id)))
  return nonEmpty([
    ...plans.map((plan) => {
      const feature = plan.featureId ? goalById.get(plan.featureId) : undefined
      return group(
        `plan:${plan.id}`,
        plan.name,
        kept.filter((task) => task.planning?.goalId === plan.id),
        {
          goalId: plan.id,
          sub: isFeature(plan) ? null : (feature?.name ?? 'no feature'),
          phases: orderedPhases(all.get(plan.id) ?? []).map((task) => phaseState(task.status))
        }
      )
    }),
    group(
      'plan:none',
      'No plan',
      kept.filter((task) => !goalById.has(task.planning?.goalId ?? ''))
    )
  ])
}
