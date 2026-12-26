// Forca fork: one project's history by day: commits with `Task:` lines, goal log notes, tidy
// receipts and task history events (fleet/plans/tasks-redesign.md, "Activity").
import type { Repo } from '../../../../shared/repository/repo-types'
import { goalsOfProject } from '../../../../shared/fleet/trackers/goal-types'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import {
  groupActivityByDay,
  type ActivityActor,
  type ActivityItem,
  type ActivityTaskEvent,
  type ProjectActivity
} from '../../../../shared/fleet/trackers/activity-types'
import { fleetGoals, localProjects } from '../overview/fleet-overview'
import { projectTaskCommits, type ProjectTaskCommits } from '../local/local-task-commits'
import { readTidyState } from '../tidy/tidy-store'

export type ProjectActivityQuery = {
  projectId: string
  since: string
  until: string
  /** The reader's time zone, minutes east of UTC; days are cut there. */
  offsetMinutes: number
}

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null

function actorOf(value: unknown): ActivityActor | null {
  const raw = jsonRecord(value)
  // Task history saves `type` and `sessionId` (TaskActor); `kind` and `chatId` are read too.
  const kind = text(raw?.type) ?? text(raw?.kind)
  return raw && kind
    ? { kind, agent: text(raw.agent), chatId: text(raw.sessionId) ?? text(raw.chatId) }
    : null
}

/** A task's `history`, when the tracker saves one; read loosely so older and newer builds agree. */
function historyOf(task: object): ActivityTaskEvent[] {
  const raw: unknown = 'history' in task ? task.history : undefined
  if (!Array.isArray(raw)) {
    return []
  }
  return raw.flatMap((entry) => {
    const event = jsonRecord(entry)
    const at = text(event?.at)
    const kind = text(event?.kind)
    if (!event || !at || !kind) {
      return []
    }
    const { at: _at, kind: _kind, actor, ...detail } = event
    return [{ at, kind, actor: actorOf(actor), detail }]
  })
}

function taskItems(task: FleetTaskSummary): ActivityItem[] {
  const of = { ref: task.ref, key: task.key, title: task.title }
  const history = historyOf(task)
  if (history.length) {
    return history.map((event) => ({ kind: 'task-event', at: event.at, event, task: of }))
  }
  return [
    ...(task.createdAt ? [{ kind: 'task-created' as const, at: task.createdAt, task: of }] : []),
    ...(task.doneAt ? [{ kind: 'task-done' as const, at: task.doneAt, task: of }] : [])
  ]
}

const none: ProjectTaskCommits = { commits: [], note: null }

export async function projectActivity(
  listRepos: () => Repo[],
  query: ProjectActivityQuery
): Promise<ProjectActivity> {
  const { projectId, since, until } = query
  const from = Date.parse(since)
  const to = Date.parse(until)
  const inRange = (at: string) => {
    const ms = Date.parse(at)
    return ms >= from && ms <= to
  }
  const repo = listRepos().find((candidate) => candidate.id === projectId)
  const [found, goals, tidy, commits] = await Promise.all([
    localProjects(listRepos, projectId).catch(() => []),
    fleetGoals(listRepos),
    readTidyState().catch(() => ({ receipts: [] })),
    repo ? projectTaskCommits(repo, since, until) : none
  ])
  const own = goalsOfProject(goals, projectId)
  const ownIds = new Set(own.map((goal) => goal.id))
  const items: ActivityItem[] = [
    ...commits.commits.map(({ keys, date, ...commit }): ActivityItem => ({
      kind: 'commit',
      at: date,
      taskKeys: keys,
      ...commit
    })),
    ...own.flatMap((goal) =>
      goal.log.map((entry): ActivityItem => ({
        kind: 'goal-log',
        at: entry.createdAt,
        goalId: goal.id,
        goalName: goal.name,
        author: entry.author,
        body: entry.body
      }))
    ),
    ...tidy.receipts
      .filter((receipt) =>
        receipt.kind === 'plans-closed'
          ? receipt.plans.some((plan) => ownIds.has(plan.id))
          : receipt.task.ref.sourceId === projectId
      )
      .map((receipt): ActivityItem => ({ kind: 'tidy', at: receipt.at, receipt })),
    ...found.flatMap((project) => project.tasks.flatMap(taskItems))
  ].filter((item) => inRange(item.at))
  return {
    projectId,
    since,
    until,
    days: groupActivityByDay(items, query.offsetMinutes),
    commitsNote: commits.note
  }
}
