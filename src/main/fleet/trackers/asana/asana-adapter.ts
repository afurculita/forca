import type {
  TaskPatch,
  TrackerCapability,
  TrackerSource
} from '../../../../shared/fleet/trackers/tracker-types'
import { TrackerUserError, type TrackerAdapter } from '../tracker-adapter'
import { matchesQuery, pageOf } from '../tracker-query'
import { AsanaAuthError, asanaList, asanaRequest, asanaToken } from './asana-client'
import { markdownToAsanaHtml } from './asana-rich-text'
import {
  COMPLETED,
  TASK_FIELDS,
  commentOf,
  sectionCategory,
  summaryOf,
  taskOf,
  type AsanaRef,
  type AsanaStory,
  type AsanaTask
} from './asana-mapping'

const CAPABILITIES: TrackerCapability[] = [
  'search',
  'get',
  'update',
  'create',
  'comments',
  'addComment',
  'fields'
]
const LIST_CACHE_MS = 30_000

export function createAsanaAdapter(): TrackerAdapter {
  const listCache = new Map<string, { at: number; tasks: AsanaTask[] }>()
  const workspaceOfProject = new Map<string, string>()

  const projectTasks = async (projectGid: string, includeDone: boolean): Promise<AsanaTask[]> => {
    const key = `${projectGid}:${includeDone}`
    const cached = listCache.get(key)
    if (cached && Date.now() - cached.at < LIST_CACHE_MS) {
      return cached.tasks
    }
    const done = includeDone ? '' : '&completed_since=now'
    const tasks = await asanaList<AsanaTask>(
      `/projects/${encodeURIComponent(projectGid)}/tasks?opt_fields=${TASK_FIELDS}${done}`
    )
    listCache.set(key, { at: Date.now(), tasks })
    return tasks
  }

  const workspaceOf = async (projectGid: string): Promise<string> => {
    const known = workspaceOfProject.get(projectGid)
    if (known) {
      return known
    }
    const project = await asanaRequest<{ workspace: AsanaRef }>(
      `/projects/${encodeURIComponent(projectGid)}?opt_fields=workspace`
    )
    workspaceOfProject.set(projectGid, project.data.workspace.gid)
    return project.data.workspace.gid
  }

  const readTask = async (gid: string): Promise<AsanaTask> =>
    (
      await asanaRequest<AsanaTask>(
        `/tasks/${encodeURIComponent(gid)}?opt_fields=${TASK_FIELDS},html_notes`
      )
    ).data

  const setTags = async (task: AsanaTask, projectGid: string, labels: string[]): Promise<void> => {
    const current = new Map((task.tags ?? []).map((tag) => [tag.name ?? '', tag.gid]))
    const wanted = new Set(labels)
    const workspace = await workspaceOf(projectGid)
    const all = await asanaList<AsanaRef>(`/workspaces/${workspace}/tags?opt_fields=name`, 2000)
    for (const [name, gid] of current) {
      if (!wanted.has(name)) {
        await asanaRequest(`/tasks/${task.gid}/removeTag`, { method: 'POST', body: { tag: gid } })
      }
    }
    for (const name of wanted) {
      if (current.has(name)) {
        continue
      }
      let gid = all.find((tag) => tag.name === name)?.gid
      if (!gid) {
        gid = (await asanaRequest<AsanaRef>('/tags', { method: 'POST', body: { name, workspace } }))
          .data.gid
      }
      await asanaRequest(`/tasks/${task.gid}/addTag`, { method: 'POST', body: { tag: gid } })
    }
  }

  const applyPatch = async (gid: string, projectGid: string, patch: TaskPatch): Promise<void> => {
    const body: Record<string, unknown> = {}
    if (patch.title !== undefined) {
      body.name = patch.title
    }
    if (patch.descriptionMarkdown !== undefined) {
      body.html_notes = markdownToAsanaHtml(patch.descriptionMarkdown)
    }
    if (patch.assigneeId !== undefined) {
      body.assignee = patch.assigneeId
    }
    if (patch.due !== undefined) {
      body.due_on = patch.due
    }
    if (patch.statusId !== undefined) {
      body.completed = patch.statusId === COMPLETED.id
    }
    if (Object.keys(body).length > 0) {
      await asanaRequest(`/tasks/${encodeURIComponent(gid)}`, { method: 'PUT', body })
    }
    if (patch.statusId !== undefined && patch.statusId !== COMPLETED.id) {
      await asanaRequest(`/sections/${encodeURIComponent(patch.statusId)}/addTask`, {
        method: 'POST',
        body: { task: gid }
      })
    }
    if (patch.labels !== undefined) {
      await setTags(await readTask(gid), projectGid, patch.labels)
    }
    if (patch.priority !== undefined && patch.priority !== null) {
      throw new TrackerUserError('Asana priority is a custom field; Orca cannot set it yet.')
    }
    listCache.clear()
  }

  return {
    describe: async () => ({ id: 'asana', label: 'Asana', capabilities: CAPABILITIES }),
    status: async () => {
      const base = { id: 'asana' as const, label: 'Asana', capabilities: CAPABILITIES }
      if (!(await asanaToken.read())) {
        return { ...base, connected: false, accountLabel: null, error: null }
      }
      try {
        const me = await asanaRequest<{ name: string; email?: string }>(
          '/users/me?opt_fields=name,email'
        )
        return {
          ...base,
          connected: true,
          accountLabel: me.data.email || me.data.name,
          error: null
        }
      } catch (error) {
        return {
          ...base,
          connected: !(error instanceof AsanaAuthError),
          accountLabel: null,
          error: error instanceof Error ? error.message : String(error)
        }
      }
    },
    sources: async () => {
      const me = await asanaRequest<{ workspaces: AsanaRef[] }>(
        '/users/me?opt_fields=workspaces.name'
      )
      const sources: TrackerSource[] = []
      for (const workspace of me.data.workspaces) {
        const projects = await asanaList<AsanaRef>(
          `/projects?workspace=${workspace.gid}&archived=false&opt_fields=name`
        )
        for (const project of projects) {
          workspaceOfProject.set(project.gid, workspace.gid)
          sources.push({
            id: project.gid,
            label: project.name ?? project.gid,
            group: workspace.name ?? null
          })
        }
      }
      return sources
    },
    search: async (query) => {
      const includeDone = !query.categories || query.categories.includes('done')
      const tasks = (await projectTasks(query.sourceId, includeDone))
        .map((task) => summaryOf(task, query.sourceId))
        .filter((task) => matchesQuery(task, query))
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
      return pageOf(tasks, query)
    },
    get: async (sourceId, id) => taskOf(await readTask(id), sourceId),
    update: async (sourceId, id, patch) => {
      await applyPatch(id, sourceId, patch)
      return taskOf(await readTask(id), sourceId)
    },
    create: async (input) => {
      const created = await asanaRequest<AsanaTask>('/tasks', {
        method: 'POST',
        body: {
          name: input.title,
          projects: [input.sourceId],
          ...(input.descriptionMarkdown
            ? { html_notes: markdownToAsanaHtml(input.descriptionMarkdown) }
            : {}),
          ...(input.assigneeId ? { assignee: input.assigneeId } : {}),
          ...(input.due ? { due_on: input.due } : {})
        }
      })
      // Section, tags and priority need their own calls after the task exists.
      const { statusId, labels, priority } = input
      if (statusId !== undefined || labels !== undefined || priority != null) {
        await applyPatch(created.data.gid, input.sourceId, { statusId, labels, priority })
      }
      listCache.clear()
      return taskOf(await readTask(created.data.gid), input.sourceId)
    },
    comments: async (_sourceId, id) =>
      (
        await asanaList<AsanaStory>(
          `/tasks/${encodeURIComponent(id)}/stories?opt_fields=type,text,created_by.name,created_at`
        )
      )
        .filter((story) => story.type === 'comment')
        .map(commentOf),
    addComment: async (_sourceId, id, bodyMarkdown) =>
      commentOf(
        (
          await asanaRequest<AsanaStory>(
            `/tasks/${encodeURIComponent(id)}/stories?opt_fields=type,text,created_by.name,created_at`,
            { method: 'POST', body: { text: bodyMarkdown } }
          )
        ).data
      ),
    fields: async (sourceId) => {
      const sections = await asanaList<AsanaRef>(
        `/projects/${encodeURIComponent(sourceId)}/sections?opt_fields=name`
      )
      const workspace = await workspaceOf(sourceId)
      const [people, tags] = await Promise.all([
        asanaList<AsanaRef>(`/users?workspace=${workspace}&opt_fields=name`, 500),
        asanaList<AsanaRef>(`/workspaces/${workspace}/tags?opt_fields=name`, 500)
      ])
      return {
        statuses: [
          ...sections.map((section) => ({
            id: section.gid,
            label: section.name ?? 'Section',
            category: sectionCategory(section.name ?? '')
          })),
          COMPLETED
        ],
        people: people.map((person) => ({ id: person.gid, name: person.name ?? person.gid })),
        labels: tags.map((tag) => tag.name ?? '').filter(Boolean),
        priorities: []
      }
    }
  }
}
