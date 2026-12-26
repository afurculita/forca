// Forca fork: what a chat's task bar does to tasks (fleet/plans/tasks-redesign.md, In a chat).
// Every change is the person's: the app's screens send no actor.
import {
  autoStatusMove,
  statusForEvent
} from '../../../../../shared/fleet/trackers/fleet-auto-status'
import { handoffComment, markedHandoff } from '../../../../../shared/fleet/trackers/phase-start'
import type {
  FleetTask,
  FleetTaskRef,
  FleetTaskSummary,
  TaskStatus
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'

async function statusesOf(client: FleetTrackersClient, ref: FleetTaskRef): Promise<TaskStatus[]> {
  const fields = await client.fields(ref.adapter, ref.sourceId).catch(() => null)
  return fields?.statuses ?? []
}

/** Links the chat to the task; `start` also moves it to In progress when it is not further on. */
export async function linkChatToTask(
  client: FleetTrackersClient,
  task: Pick<FleetTaskSummary, 'ref' | 'status'>,
  chatId: string,
  start: boolean
): Promise<FleetTask> {
  const status = start
    ? autoStatusMove('started', task.status, await statusesOf(client, task.ref))
    : null
  const saved = await client.update(task.ref, {
    chatId,
    ...(status ? { statusId: status.id } : {})
  })
  notifyFleetTasksChanged()
  return saved
}

export async function unlinkChat(
  client: FleetTrackersClient,
  ref: FleetTaskRef,
  chatId: string
): Promise<void> {
  await client.update(ref, { unlinkChatId: chatId })
  notifyFleetTasksChanged()
}

/** Moves the task to the tracker's review status; false when it has none. */
export async function markInReview(
  client: FleetTrackersClient,
  ref: FleetTaskRef,
  chatId: string
): Promise<boolean> {
  const review = statusForEvent('review', await statusesOf(client, ref))
  if (!review) {
    return false
  }
  await client.update(ref, { statusId: review.id, chatId })
  notifyFleetTasksChanged()
  return true
}

/** The same as `orca fleet-tasks finish --handoff`: the note, then Done. */
export async function finishTask(
  client: FleetTrackersClient,
  ref: FleetTaskRef,
  chatId: string,
  note: string
): Promise<boolean> {
  const done = statusForEvent('done', await statusesOf(client, ref))
  if (!done) {
    return false
  }
  await client.addComment(ref, handoffComment(note))
  await client.update(ref, { statusId: done.id, chatId })
  notifyFleetTasksChanged()
  return true
}

export type ChatTaskDraft = {
  projectId: string
  title: string
  body: string
  chatId: string
  /** The chat's task: the new one is a follow-up of it, in its plan. */
  from: FleetTaskSummary | null
  /** Work on it now: In progress, the chat's task. */
  start: boolean
}

/** A Local task made from a chat, linked to it (`orca fleet-tasks follow` with a chat's task). */
export async function createChatTask(
  client: FleetTrackersClient,
  draft: ChatTaskDraft
): Promise<FleetTask> {
  const from = draft.from?.ref.adapter === 'local' && draft.from.ref.sourceId === draft.projectId
  const fields = draft.start
    ? await client.fields('local', draft.projectId).catch(() => null)
    : null
  const started = fields ? statusForEvent('started', fields.statuses) : null
  const made = await client.create('local', {
    sourceId: draft.projectId,
    title: draft.title,
    chatId: draft.chatId,
    ...(draft.body.trim() ? { descriptionMarkdown: draft.body.trim() } : {}),
    ...(started ? { statusId: started.id } : {}),
    ...(from && draft.from
      ? {
          cameFrom: draft.from.ref,
          labels: ['follow-up'],
          ...(draft.from.planning?.goalId ? { goalId: draft.from.planning.goalId } : {})
        }
      : {})
  })
  notifyFleetTasksChanged()
  return made
}

const BRIEF_LIMIT = 600

const cut = (text: string): string => {
  const trimmed = text.trim().replace(/\n{3,}/g, '\n\n')
  return trimmed.length > BRIEF_LIMIT ? `${trimmed.slice(0, BRIEF_LIMIT).trimEnd()} …` : trimmed
}

/** What the agent reads about a task named with `#KEY`: title, description and last handoff. */
export async function taskBrief(
  client: FleetTrackersClient,
  task: Pick<FleetTaskSummary, 'ref' | 'key' | 'title'>
): Promise<string> {
  const [full, comments] = await Promise.all([
    client.get(task.ref).catch(() => null),
    client.comments(task.ref).catch(() => [])
  ])
  return briefText(task, full?.descriptionMarkdown ?? '', markedHandoff(comments))
}

export function briefText(
  task: Pick<FleetTaskSummary, 'key' | 'title'>,
  description: string,
  handoff: string | null
): string {
  const lines = [`[Task ${task.key}: ${task.title}]`]
  if (description.trim()) {
    lines.push(cut(description))
  }
  if (handoff?.trim()) {
    lines.push(`Last handoff: ${cut(handoff)}`)
  }
  return lines.join('\n')
}
