import type {
  FleetTask,
  FleetTaskSummary,
  TaskComment,
  TaskStatus,
  TaskStatusCategory
} from '../../../../shared/fleet/trackers/tracker-types'
import { asanaHtmlToMarkdown } from './asana-rich-text'

export const COMPLETED: TaskStatus = { id: 'completed', label: 'Completed', category: 'done' }
export const TASK_FIELDS = [
  'name',
  'completed',
  'assignee.name',
  'due_on',
  'tags.name',
  'permalink_url',
  'created_at',
  'modified_at',
  'memberships.project.gid',
  'memberships.section.gid',
  'memberships.section.name'
].join(',')

export type AsanaRef = { gid: string; name?: string }
export type AsanaTask = {
  gid: string
  name: string
  completed: boolean
  assignee: AsanaRef | null
  due_on: string | null
  tags?: AsanaRef[]
  permalink_url?: string
  created_at?: string
  modified_at?: string
  html_notes?: string
  memberships?: { project?: AsanaRef; section?: AsanaRef }[]
}
export type AsanaStory = {
  gid: string
  type: string
  text?: string
  created_by?: AsanaRef | null
  created_at: string
}

/** A section name tells the category; Asana has no status categories of its own. */
export function sectionCategory(name: string): TaskStatusCategory {
  if (/\b(done|complete|completed|shipped|closed)\b/i.test(name)) {
    return 'done'
  }
  if (/progress|doing|review|active|started|wip/i.test(name)) {
    return 'doing'
  }
  return 'todo'
}

function statusOf(task: AsanaTask, projectGid: string): TaskStatus | null {
  if (task.completed) {
    return COMPLETED
  }
  const section = task.memberships?.find((m) => m.project?.gid === projectGid)?.section
  return section
    ? {
        id: section.gid,
        label: section.name ?? 'Section',
        category: sectionCategory(section.name ?? '')
      }
    : null
}

export function summaryOf(task: AsanaTask, projectGid: string): FleetTaskSummary {
  return {
    ref: { adapter: 'asana', sourceId: projectGid, id: task.gid },
    // Asana shows no short keys; the last digits of the gid are enough to tell tasks apart.
    key: `ASANA-${task.gid.slice(-6)}`,
    title: task.name || '(untitled)',
    status: statusOf(task, projectGid),
    assignee: task.assignee ? { id: task.assignee.gid, name: task.assignee.name ?? '' } : null,
    labels: (task.tags ?? []).map((tag) => tag.name ?? '').filter(Boolean),
    priority: null,
    due: task.due_on,
    url: task.permalink_url ?? null,
    createdAt: task.created_at ?? null,
    updatedAt: task.modified_at ?? null
  }
}

export function taskOf(task: AsanaTask, projectGid: string): FleetTask {
  return {
    ...summaryOf(task, projectGid),
    descriptionMarkdown: asanaHtmlToMarkdown(task.html_notes)
  }
}

export function commentOf(story: AsanaStory): TaskComment {
  return {
    id: story.gid,
    author: story.created_by?.name ?? 'Asana',
    bodyMarkdown: story.text ?? '',
    createdAt: story.created_at
  }
}
