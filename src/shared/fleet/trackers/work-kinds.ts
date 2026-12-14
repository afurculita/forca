// Forca fork: plans, phases and the side work they spawn, read from Local tasks
// (fleet/plans/work-tracking.md, phase B).
import { fleetTaskUri, type FleetTaskSummary } from './tracker-types'

/** Labels that give a task its kind; a task with none is plain work. */
export const WORK_KINDS = ['decision', 'verify', 'phase', 'follow-up'] as const
export type WorkKind = (typeof WORK_KINDS)[number]

export const WORK_KIND_LABEL: Record<WorkKind, string> = {
  decision: 'Decision',
  verify: 'Verify',
  phase: 'Phase',
  'follow-up': 'Follow-up'
}

type Task = Pick<FleetTaskSummary, 'ref' | 'key' | 'labels' | 'status' | 'planning' | 'createdAt'>

/** The task's kind, from its labels; a decision wins over the rest. */
export function workKind(task: Pick<FleetTaskSummary, 'labels'>): WorkKind | null {
  const labels = task.labels.map((label) => label.toLowerCase())
  return WORK_KINDS.find((kind) => labels.includes(kind)) ?? null
}

export function isOpenTask(task: Pick<FleetTaskSummary, 'status'>): boolean {
  return task.status?.category !== 'done'
}

/** An open question for the user; it shows under Needs you until it is done. */
export function isOpenDecision(task: Pick<FleetTaskSummary, 'labels' | 'status'>): boolean {
  return isOpenTask(task) && workKind(task) === 'decision'
}

export type WorkLeft = Record<WorkKind | 'other', number>

/** Open tasks by kind: what is still left to do. */
export function workLeft(tasks: readonly Pick<FleetTaskSummary, 'labels' | 'status'>[]): WorkLeft {
  const left: WorkLeft = { phase: 0, 'follow-up': 0, decision: 0, verify: 0, other: 0 }
  for (const task of tasks) {
    if (isOpenTask(task)) {
      left[workKind(task) ?? 'other'] += 1
    }
  }
  return left
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** "1 phase · 2 follow-ups · 1 decision · 3 to verify", or "Nothing left". */
export function workLeftText(left: WorkLeft): string {
  const parts = [
    left.phase ? plural(left.phase, 'phase', 'phases') : null,
    left['follow-up'] ? plural(left['follow-up'], 'follow-up', 'follow-ups') : null,
    left.other ? plural(left.other, 'task', 'tasks') : null,
    left.decision ? plural(left.decision, 'decision', 'decisions') : null,
    left.verify ? `${left.verify} to verify` : null
  ].filter((part): part is string => part !== null)
  return parts.length ? parts.join(' · ') : 'Nothing left'
}

/**
 * A plan's progress in one line: "2 of 4 phases · 1 follow-up · 1 decision". A goal with no phases
 * counts all its tasks instead: "3 of 7 done · 1 to verify".
 */
export function workProgressText(
  tasks: readonly Pick<FleetTaskSummary, 'labels' | 'status'>[]
): string {
  const phases = tasks.filter((task) => workKind(task) === 'phase')
  const doneOf = (list: typeof tasks) => list.filter((task) => !isOpenTask(task)).length
  const head = phases.length
    ? `${doneOf(phases)} of ${plural(phases.length, 'phase', 'phases')}`
    : `${doneOf(tasks)} of ${tasks.length} done`
  const left = workLeft(tasks)
  // With no phases the head already counts plain tasks.
  const rest = workLeftText({ ...left, phase: 0, other: phases.length ? left.other : 0 })
  return rest === 'Nothing left' ? head : `${head} · ${rest}`
}

export type WorkTreeNode<T extends Task> = { task: T; children: WorkTreeNode<T>[] }

const keyNumber = (task: Task) => Number(/(\d+)$/.exec(task.key ?? '')?.[1] ?? Number.MAX_VALUE)
/** Oldest first: by creation time, then by key number. */
export const byCreation = (a: Task, b: Task): number =>
  (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || keyNumber(a) - keyNumber(b)

/**
 * Tasks nested under the task they came from. A task whose origin is outside the list is a root.
 * Each task shows once, even if hand-edited links form a loop.
 */
export function workTree<T extends Task>(tasks: readonly T[]): WorkTreeNode<T>[] {
  const byUri = new Map(tasks.map((task) => [fleetTaskUri(task.ref), task]))
  const children = new Map<string, T[]>()
  const roots: T[] = []
  for (const task of tasks) {
    const from = task.planning?.cameFrom ? fleetTaskUri(task.planning.cameFrom.ref) : null
    if (from && byUri.has(from) && from !== fleetTaskUri(task.ref)) {
      children.set(from, [...(children.get(from) ?? []), task])
    } else {
      roots.push(task)
    }
  }
  const placed = new Set<string>()
  const grow = (task: T): WorkTreeNode<T> => {
    const uri = fleetTaskUri(task.ref)
    placed.add(uri)
    const kids = (children.get(uri) ?? []).filter((kid) => !placed.has(fleetTaskUri(kid.ref)))
    return { task, children: kids.sort(byCreation).map(grow) }
  }
  const tree = roots.sort(byCreation).map(grow)
  // Tasks in a loop have no root; show them at the top instead of dropping them.
  for (const task of [...tasks].sort(byCreation)) {
    if (!placed.has(fleetTaskUri(task.ref))) {
      tree.push(grow(task))
    }
  }
  return tree
}
