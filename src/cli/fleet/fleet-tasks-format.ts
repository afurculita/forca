// Forca fork: plain-text output for `orca fleet-tasks ...`.
import type { TaskCommits } from '../../shared/fleet/trackers/task-commits'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskSummary,
  type TaskComment,
  type TaskPage,
  type TrackerSource,
  type TrackerStatus
} from '../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../shared/fleet/trackers/goal-types'

export function formatFleetTrackers(trackers: TrackerStatus[]): string {
  if (!trackers.length) {
    return 'No task trackers. Set them up in Orca Settings > Integrations.'
  }
  return trackers
    .map((tracker) => {
      const state = tracker.connected
        ? `connected${tracker.accountLabel ? ` as ${tracker.accountLabel}` : ''}`
        : (tracker.error ?? 'not connected')
      return `${tracker.id}\t${tracker.label}\t${state}`
    })
    .join('\n')
}

export function formatFleetSources(sources: TrackerSource[]): string {
  if (!sources.length) {
    return 'No sources.'
  }
  return sources
    .map((source) => [source.id, source.label, source.group].filter(Boolean).join('\t'))
    .join('\n')
}

/** Goal, blocked and waits-on, for trackers that keep them. */
function planningLines(task: FleetTaskSummary, goals: FleetGoal[]): string[] {
  const planning = task.planning
  if (!planning) {
    return []
  }
  const waits = planning.waitsOn.map((wait) => {
    const state = wait.done === true ? 'done' : wait.done === false ? 'not done' : 'unknown'
    return `  ${wait.key ?? wait.ref.id} ${wait.title ?? ''} (${state})\n    ${fleetTaskUri(wait.ref)}`
  })
  return [
    ...(planning.goalId
      ? [
          `Goal: ${goals.find((goal) => goal.id === planning.goalId)?.name ?? 'unknown'} (${planning.goalId})`
        ]
      : []),
    ...(planning.blockedReason ? [`Blocked: ${planning.blockedReason}`] : []),
    ...(waits.length ? ['Waits on:', ...waits] : []),
    ...(planning.cameFrom
      ? [
          `Came from: ${planning.cameFrom.key ?? planning.cameFrom.ref.id} ${planning.cameFrom.title ?? ''}`.trimEnd()
        ]
      : []),
    ...(planning.blocked && !planning.blockedReason ? ['Blocked: waiting on other tasks'] : []),
    ...(planning.chats?.length ? [`Chats: ${planning.chats.join(', ')}`] : [])
  ]
}

function taskLine(task: FleetTaskSummary): string {
  const status = `${task.status?.label ?? 'no status'}${task.planning?.blocked ? ', blocked' : ''}`
  const who = task.assignee ? `\t@${task.assignee.name}` : ''
  return `${task.key}\t${status}\t${task.title}${who}\n  ${fleetTaskUri(task.ref)}`
}

export function formatFleetTaskPage(page: TaskPage): string {
  if (!page.tasks.length) {
    return 'No tasks.'
  }
  const more = page.nextCursor ? ['', 'More tasks exist; raise --limit to see them.'] : []
  return [...page.tasks.map(taskLine), ...more].join('\n')
}

export function formatFleetTask(task: FleetTask, goals: FleetGoal[] = []): string {
  const lines = [
    `${task.key} ${task.title}`,
    `Task: ${fleetTaskUri(task.ref)}`,
    ...(task.url ? [`URL: ${task.url}`] : []),
    `Status: ${task.status?.label ?? 'none'}`,
    `Assignee: ${task.assignee?.name ?? 'unassigned'}`,
    ...(task.priority ? [`Priority: ${task.priority}`] : []),
    ...(task.due ? [`Due: ${task.due}`] : []),
    ...(task.labels.length ? [`Labels: ${task.labels.join(', ')}`] : []),
    ...planningLines(task, goals),
    ...(task.createdAt ? [`Created: ${task.createdAt}`] : []),
    ...(task.doneAt ? [`Closed: ${task.doneAt}`] : []),
    ...(task.updatedAt ? [`Updated: ${task.updatedAt}`] : [])
  ]
  if (task.descriptionMarkdown.trim()) {
    lines.push('', task.descriptionMarkdown.trim())
  }
  return lines.join('\n')
}

export function formatFleetComments(comments: TaskComment[]): string {
  if (!comments.length) {
    return 'No comments.'
  }
  return comments
    .map((comment) => `${comment.author} (${comment.createdAt}):\n${comment.bodyMarkdown.trim()}`)
    .join('\n\n')
}

export function formatFleetTaskCommits(found: TaskCommits): string {
  if (found.note) {
    return found.note
  }
  if (!found.commits.length) {
    return 'No commits name this task. Add a `Task: <KEY>` line to the commit message.'
  }
  return found.commits
    .map((c) => {
      const where = c.branch ? `\t(only on ${c.branch})` : ''
      return `${c.shortHash}\t${c.date.slice(0, 10)}\t${c.subject}${where}`
    })
    .join('\n')
}
