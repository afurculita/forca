// Forca fork: sorts tasks into the Tasks overview's sections (fleet/plans/task-projects.md, phase 3).
import type { FleetTaskSummary } from './tracker-types'
import { statusRank } from './fleet-auto-status'
import { isOpenDecision } from './work-kinds'

export type OverviewFilter = { goalId: string | null; projectId: string | null }

export type OverviewSections = {
  needsYou: FleetTaskSummary[]
  blocked: FleetTaskSummary[]
  inProgress: FleetTaskSummary[]
  inReview: FleetTaskSummary[]
  upNext: FleetTaskSummary[]
  doneRecently: FleetTaskSummary[]
}

const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low']

function priorityRank(priority: string | null): number {
  const at = priority ? PRIORITY_ORDER.indexOf(priority.toLowerCase()) : -1
  return at === -1 ? PRIORITY_ORDER.length : at
}

/** Most urgent first, then the nearest due date, then the most recently changed. */
export function byUrgency(a: FleetTaskSummary, b: FleetTaskSummary): number {
  return (
    priorityRank(a.priority) - priorityRank(b.priority) ||
    (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
    (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
  )
}

const byRecent = (a: FleetTaskSummary, b: FleetTaskSummary) =>
  (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

/**
 * Each task lands in one section, the first that fits: needs you (an agent waiting, or an open
 * decision), blocked, in review,
 * in progress, up next. Done tasks go to done recently.
 */
export function overviewSections(
  tasks: readonly FleetTaskSummary[],
  filter: OverviewFilter,
  needsYou: (task: FleetTaskSummary) => boolean
): OverviewSections {
  const sections: OverviewSections = {
    needsYou: [],
    blocked: [],
    inProgress: [],
    inReview: [],
    upNext: [],
    doneRecently: []
  }
  for (const task of tasks) {
    if (filter.projectId && task.ref.sourceId !== filter.projectId) {
      continue
    }
    if (filter.goalId && task.planning?.goalId !== filter.goalId) {
      continue
    }
    const rank = statusRank(task.status)
    if (rank === 4) {
      sections.doneRecently.push(task)
    } else if (needsYou(task) || isOpenDecision(task)) {
      sections.needsYou.push(task)
    } else if (task.planning?.blocked) {
      sections.blocked.push(task)
    } else if (rank === 3) {
      sections.inReview.push(task)
    } else if (rank === 2) {
      sections.inProgress.push(task)
    } else {
      sections.upNext.push(task)
    }
  }
  sections.upNext.sort(byUrgency)
  sections.blocked.sort(byUrgency)
  sections.doneRecently.sort(byRecent)
  sections.inProgress.sort(byRecent)
  sections.inReview.sort(byRecent)
  return sections
}
