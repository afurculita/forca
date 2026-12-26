// Forca fork: what the Now view shows, worked out from the project's tasks and goals, the facts of
// their chats, commit counts and pull requests (fleet/plans/tasks-redesign.md, "Now").
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import { isDraftGoal, type FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import {
  isForUser,
  needsYouItems,
  type NeedsYouItem
} from '../../../../../../../shared/fleet/trackers/needs-you'
import { canStartPhase } from '../../../../../../../shared/fleet/trackers/phase-start'
import {
  byRoadmapOrder,
  orderedPhases,
  roadmapColumn
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { TaskActor } from '../../../../../../../shared/fleet/trackers/task-history'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask, workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { askingChat } from '../../../../../../../shared/fleet/trackers/decision-answer'
import { statusId } from '../../ui/task-glyphs'

const WEEK_MS = 7 * 86_400_000

export type NowCounts = {
  needYou: number
  working: number
  inReview: number
  todo: number
  backlog: number
  doneThisWeek: number
}

export type NowNeed = {
  item: NeedsYouItem
  /** The plan the task is in, if any. */
  planName: string | null
  /** Who asked or made it, and the chat it was in. */
  by: TaskActor | null
  chatTitle: string | null
  /** A plan's phases and the decisions inside it. */
  phases: number
  decisions: number
}

export type PhasePlace = { number: number; of: number }

export type WorkingCard = {
  task: FleetTaskSummary
  chat: ChatFacts
  planName: string | null
  phase: PhasePlace | null
  commits: number
}

export type ReviewRow = {
  task: FleetTaskSummary
  planName: string | null
  commits: number
  pr: number | null
  openChecks: number
}

export type UpNextRow = {
  task: FleetTaskSummary
  goal: FleetGoal
  phase: PhasePlace
  /** The key of the task it waits on, when that is not done. */
  waitsOn: string | null
  blockedReason: string | null
  ready: boolean
}

export type NowModel = {
  counts: NowCounts
  needs: NowNeed[]
  working: WorkingCard[]
  inReview: ReviewRow[]
  upNext: UpNextRow[]
}

export type NowInput = {
  projectId: string
  tasks: readonly FleetTaskSummary[]
  goals: readonly FleetGoal[]
  chats: ReadonlyMap<string, ChatFacts>
  commits: ReadonlyMap<string, number>
  pullRequests: ReadonlyMap<string, number>
  now?: number
}

/** Chats the Now view names: those on tasks in progress, those that asked, those that planned. */
export function nowChatIds(
  tasks: readonly FleetTaskSummary[],
  goals: readonly FleetGoal[]
): string[] {
  const planners = goals.flatMap((goal) =>
    isDraftGoal(goal) && !goal.done && goal.planChat ? [goal.planChat] : []
  )
  return planners.concat(
    tasks.flatMap((task) => {
      if (!isOpenTask(task)) {
        return []
      }
      if (isForUser(task)) {
        const asked = askingChat(task)
        return asked ? [asked] : []
      }
      return task.status?.category === 'doing' ? (task.planning?.chats ?? []) : []
    })
  )
}

const latestFirst = (a: FleetTaskSummary, b: FleetTaskSummary): number =>
  (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

/** Who made the task: the actor of its first event, when it has a history. */
function madeBy(task: FleetTaskSummary): TaskActor | null {
  const event = task.history?.find((entry) => entry.kind === 'asked' || entry.kind === 'created')
  return event?.actor ?? null
}

const RUN_RANK: Record<string, number> = { working: 0, waiting: 1 }

export function nowModel(input: NowInput): NowModel {
  const { tasks, goals, chats, commits, pullRequests } = input
  const now = input.now ?? Date.now()
  const goalById = new Map(goals.map((goal) => [goal.id, goal]))
  const byGoal = new Map<string, FleetTaskSummary[]>()
  for (const task of tasks) {
    const goalId = task.planning?.goalId
    if (goalId) {
      byGoal.set(goalId, [...(byGoal.get(goalId) ?? []), task])
    }
  }
  const phasesOf = new Map<string, FleetTaskSummary[]>()
  const phasesIn = (goalId: string): FleetTaskSummary[] => {
    const known = phasesOf.get(goalId)
    if (known) {
      return known
    }
    const phases = orderedPhases(byGoal.get(goalId) ?? [])
    phasesOf.set(goalId, phases)
    return phases
  }
  const planName = (task: FleetTaskSummary): string | null => {
    const goalId = task.planning?.goalId
    return goalId ? (goalById.get(goalId)?.name ?? null) : null
  }
  const phasePlace = (task: FleetTaskSummary): PhasePlace | null => {
    const goalId = task.planning?.goalId
    if (!goalId || workKind(task) !== 'phase') {
      return null
    }
    const phases = phasesIn(goalId)
    const index = phases.findIndex((phase) => phase.ref.id === task.ref.id)
    return index === -1 ? null : { number: index + 1, of: phases.length }
  }
  const commitsOf = (task: FleetTaskSummary) => commits.get(task.key.toUpperCase()) ?? 0

  const needs = needsYouItems(tasks, goals, input.projectId).map((item): NowNeed => {
    if (item.kind === 'plan') {
      const own = byGoal.get(item.goal.id) ?? []
      const planChat = item.goal.planChat ? chats.get(item.goal.planChat) : undefined
      return {
        item,
        planName: null,
        by: planChat?.agent ? { type: 'agent', agent: planChat.agent } : null,
        chatTitle: planChat?.title ?? null,
        phases: own.filter((task) => workKind(task) === 'phase').length,
        decisions: own.filter((task) => workKind(task) === 'decision').length
      }
    }
    const asked = askingChat(item.task)
    return {
      item,
      planName: planName(item.task),
      by: madeBy(item.task),
      chatTitle: asked ? (chats.get(asked)?.title ?? null) : null,
      phases: 0,
      decisions: 0
    }
  })

  // One card per task, and a chat on several tasks counts for the latest changed one only.
  const usedChats = new Set<string>()
  const working: WorkingCard[] = []
  for (const task of tasks
    .filter((task) => isOpenTask(task) && !isForUser(task) && task.status?.category === 'doing')
    .sort(latestFirst)) {
    const chat = (task.planning?.chats ?? [])
      .flatMap((id) => {
        const facts = chats.get(id)
        return facts && !usedChats.has(id) && facts.state && facts.state in RUN_RANK ? [facts] : []
      })
      .sort((a, b) => RUN_RANK[a.state ?? ''] - RUN_RANK[b.state ?? ''])[0]
    if (chat) {
      usedChats.add(chat.sessionId)
      working.push({
        task,
        chat,
        planName: planName(task),
        phase: phasePlace(task),
        commits: commitsOf(task)
      })
    }
  }

  const openChecksFrom = new Map<string, number>()
  for (const task of tasks) {
    const from = task.planning?.cameFrom
    if (from && isOpenTask(task) && workKind(task) === 'verify') {
      const uri = fleetTaskUri(from.ref)
      openChecksFrom.set(uri, (openChecksFrom.get(uri) ?? 0) + 1)
    }
  }
  const inReview = tasks
    .filter((task) => isOpenTask(task) && statusId(task.status) === 'review')
    .sort(latestFirst)
    .map((task): ReviewRow => ({
      task,
      planName: planName(task),
      commits: commitsOf(task),
      pr: pullRequests.get(fleetTaskUri(task.ref)) ?? null,
      openChecks: openChecksFrom.get(fleetTaskUri(task.ref)) ?? 0
    }))

  const active = byRoadmapOrder(
    goals.filter((goal) => goal.kind !== 'feature' && !goal.done && !isDraftGoal(goal))
  )
    .map((goal) => ({ goal, column: roadmapColumn(goal, byGoal.get(goal.id) ?? []) }))
    .filter(({ column }) => column === 'now' || column === 'next')
    .sort((a, b) => (a.column === b.column ? 0 : a.column === 'now' ? -1 : 1))
  const upNext = active.flatMap(({ goal }): UpNextRow[] => {
    const phases = phasesIn(goal.id)
    const index = phases.findIndex((phase) => phase.status?.category === 'todo' || !phase.status)
    const next = phases[index]
    if (!next) {
      return []
    }
    const waitsOn = next.planning?.waitsOn.find((entry) => entry.done !== true) ?? null
    return [
      {
        task: next,
        goal,
        phase: { number: index + 1, of: phases.length },
        waitsOn: waitsOn ? (waitsOn.key ?? waitsOn.title ?? waitsOn.ref.id) : null,
        blockedReason: next.planning?.blockedReason ?? null,
        ready: canStartPhase(next)
      }
    ]
  })

  const open = tasks.filter(isOpenTask)
  const doneAt = (task: FleetTaskSummary) => Date.parse(task.doneAt ?? task.updatedAt ?? '')
  return {
    counts: {
      needYou: needs.length,
      working: working.length,
      inReview: inReview.length,
      todo: open.filter((task) => !isForUser(task) && statusId(task.status) === 'todo').length,
      backlog: open.filter((task) => statusId(task.status) === 'backlog').length,
      doneThisWeek: tasks.filter(
        (task) => task.status?.category === 'done' && now - doneAt(task) <= WEEK_MS
      ).length
    },
    needs,
    working,
    inReview,
    upNext
  }
}

/** The decision number keys answer: the first one with options to pick. */
export function topDecision(needs: readonly NowNeed[]): FleetTaskSummary | null {
  for (const need of needs) {
    if (need.item.kind === 'decision' && need.item.task.decision?.options.length) {
      return need.item.task
    }
  }
  return null
}
