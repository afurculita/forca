// Forca fork: what the sidebar's Work section shows for one project: the tasks being worked on
// now, what needs the user, and the goals with their phases (fleet/plans/work-in-forca.md, A).
import { isDraftGoal, type FleetGoal } from './goal-types'
import { isForUser, needsYouItems, type NeedsYouItem } from './needs-you'
import type { Progress } from './overview-types'
import { fleetTaskUri, type FleetTaskSummary } from './tracker-types'
import { canStartPhase } from './phase-start'
import { byCreation, isOpenTask, workKind, workProgressText } from './work-kinds'

export type SidebarNow = { task: FleetTaskSummary; via: 'workspace' | 'chat' }

export type SidebarGoal = {
  goal: FleetGoal
  progress: Progress
  /** "2 of 4 phases · 1 follow-up · 1 decision". */
  line: string
  /** The goal's phases, oldest first, done ones included. */
  phases: FleetTaskSummary[]
  /** The phase to start next, when none is in progress and the goal is approved (B, D). */
  startable: FleetTaskSummary | null
}

export type SidebarWork = {
  now: SidebarNow[]
  /** Open decisions, then things to verify, then plans to approve (`needsYouItems`). */
  needsYou: NeedsYouItem[]
  /** Goals with open work, the most recently changed first. */
  goals: SidebarGoal[]
  /** Goals marked done or with nothing open. */
  doneGoals: SidebarGoal[]
  /** The task each chat works on, by chat session id. */
  chatTask: Map<string, FleetTaskSummary>
}

export type SidebarWorkContext = {
  /** Session ids of the chats open in the current workspace. */
  chatIds: ReadonlySet<string>
  /** Task links the current workspace is linked to. */
  linked: ReadonlySet<string>
  /** The project, so plans of other projects stay out of Needs you; missing keeps every goal. */
  projectId?: string
}

const latest = (a: FleetTaskSummary, b: FleetTaskSummary): number =>
  (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

/** In progress before other open tasks, open before done; then the most recently changed. */
const busiest = (a: FleetTaskSummary, b: FleetTaskSummary): number => {
  const rank = (task: FleetTaskSummary) =>
    !isOpenTask(task) ? 2 : task.status?.category === 'doing' ? 0 : 1
  return rank(a) - rank(b) || latest(a, b)
}

function goalWork(goal: FleetGoal, own: FleetTaskSummary[]): SidebarGoal {
  const phases = own.filter((task) => workKind(task) === 'phase').sort(byCreation)
  const running = phases.some((task) => task.status?.category === 'doing')
  return {
    goal,
    progress: { done: own.filter((task) => !isOpenTask(task)).length, total: own.length },
    line: workProgressText(own),
    phases,
    startable: running || isDraftGoal(goal) ? null : (phases.find(canStartPhase) ?? null)
  }
}

export function sidebarWork(
  tasks: readonly FleetTaskSummary[],
  goals: readonly FleetGoal[],
  context: SidebarWorkContext
): SidebarWork {
  const open = tasks.filter(isOpenTask)
  const now: SidebarNow[] = open
    .filter((task) => !isForUser(task))
    .flatMap((task): SidebarNow[] => {
      if (context.linked.has(fleetTaskUri(task.ref))) {
        return [{ task, via: 'workspace' }]
      }
      // A chat that only created the task (a planning chat writing phases) is not working on it.
      const chats = task.status?.category === 'doing' ? (task.planning?.chats ?? []) : []
      return chats.some((id) => context.chatIds.has(id)) ? [{ task, via: 'chat' }] : []
    })
    .sort((a, b) => busiest(a.task, b.task))

  const needsYou = needsYouItems(tasks, goals, context.projectId ?? null)

  const byGoal = new Map<string, FleetTaskSummary[]>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId) {
      byGoal.set(goalId, [...(byGoal.get(goalId) ?? []), task])
    }
  }
  const changed = (own: FleetTaskSummary[]) =>
    own.reduce((at, task) => ((task.updatedAt ?? '') > at ? (task.updatedAt ?? '') : at), '')
  const withTasks = goals.filter((goal) => byGoal.has(goal.id))
  const isOpenGoal = (goal: FleetGoal) => !goal.done && (byGoal.get(goal.id) ?? []).some(isOpenTask)
  const toWork = (goal: FleetGoal) => goalWork(goal, byGoal.get(goal.id) ?? [])
  const recent = (a: FleetGoal, b: FleetGoal) =>
    changed(byGoal.get(b.id) ?? []).localeCompare(changed(byGoal.get(a.id) ?? []))

  const chatTask = new Map<string, FleetTaskSummary>()
  const started = (task: FleetTaskSummary) => task.status?.category !== 'todo'
  for (const task of tasks.filter((task) => !isForUser(task) && started(task)).sort(busiest)) {
    for (const id of task.planning?.chats ?? []) {
      if (!chatTask.has(id)) {
        chatTask.set(id, task)
      }
    }
  }

  return {
    now,
    needsYou,
    goals: withTasks.filter(isOpenGoal).sort(recent).map(toWork),
    doneGoals: withTasks
      .filter((goal) => !isOpenGoal(goal))
      .sort(recent)
      .map(toWork),
    chatTask
  }
}

/**
 * Plans of one feature sit together, after the feature's own row when it has one, in the order
 * the first of them appears (fleet/plans/task-keys-features.md, phase 2). `heading` is the
 * feature to name above a plan that starts its feature's group without the feature's own row.
 */
export function goalsByFeature(
  list: readonly SidebarGoal[]
): { work: SidebarGoal; heading: string | null }[] {
  const order: string[] = []
  const groups = new Map<string, SidebarGoal[]>()
  for (const work of list) {
    const key = work.goal.featureId ?? work.goal.id
    const group = groups.get(key)
    if (group) {
      group.push(work)
    } else {
      groups.set(key, [work])
      order.push(key)
    }
  }
  return order.flatMap((key) => {
    const group = groups.get(key) ?? []
    const own = group.findIndex((work) => work.goal.id === key)
    const sorted = own > 0 ? [group[own], ...group.filter((_, i) => i !== own)] : group
    return sorted.map((work, index) => ({
      work,
      heading: index === 0 && work.goal.featureId ? work.goal.featureId : null
    }))
  })
}

/** How many things wait on the user in one project (the Tasks row's count, FOR-543). */
export function needsYouCount(
  tasks: readonly FleetTaskSummary[],
  goals: readonly FleetGoal[],
  projectId: string
): number {
  return needsYouItems(tasks, goals, projectId).length
}
