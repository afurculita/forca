#!/usr/bin/env node
// Example Forca custom tracker: tasks in a JSON file. Protocol: README.md in this folder.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const FILE = process.env.TRACKER_FILE || join(import.meta.dirname, 'tasks.json')
const STATUSES = [
  { id: 'todo', label: 'To do', category: 'todo' },
  { id: 'doing', label: 'In progress', category: 'doing' },
  { id: 'done', label: 'Done', category: 'done' }
]

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { nextId: 1, tasks: [] }
}

function save(db) {
  writeFileSync(FILE, `${JSON.stringify(db, null, 2)}\n`)
}

function view(task) {
  return { ...task, key: `EX-${task.id}`, status: STATUSES.find((s) => s.id === task.status) }
}

function find(db, id) {
  const task = db.tasks.find((t) => t.id === id)
  if (!task) {
    throw new Error(`No task ${id}`)
  }
  return task
}

function applyPatch(task, patch) {
  if (patch.title !== undefined) {
    task.title = patch.title
  }
  if (patch.descriptionMarkdown !== undefined) {
    task.description = patch.descriptionMarkdown
  }
  if (patch.statusId !== undefined) {
    task.status = patch.statusId
  }
  if (patch.assigneeId !== undefined) {
    task.assignee = patch.assigneeId && { id: patch.assigneeId, name: patch.assigneeId }
  }
  if (patch.labels !== undefined) {
    task.labels = patch.labels
  }
  if (patch.priority !== undefined) {
    task.priority = patch.priority
  }
  if (patch.due !== undefined) {
    task.due = patch.due
  }
  task.updatedAt = new Date().toISOString()
}

const handlers = {
  describe: () => ({
    capabilities: ['search', 'get', 'update', 'create', 'comments', 'addComment', 'fields']
  }),
  sources: () => [{ id: 'default', label: 'Example tasks' }],
  search: (p) => {
    const text = (p.text || '').toLowerCase()
    const tasks = load()
      .tasks.map(view)
      .filter(
        (t) => !text || `${t.key} ${t.title} ${t.description || ''}`.toLowerCase().includes(text)
      )
      .filter((t) => !p.categories?.length || p.categories.includes(t.status?.category))
    return { tasks, nextCursor: null }
  },
  get: (p) => view(find(load(), p.id)),
  update: (p) => {
    const db = load()
    const task = find(db, p.id)
    applyPatch(task, p.patch)
    save(db)
    return view(task)
  },
  create: (p) => {
    const db = load()
    const now = new Date().toISOString()
    const task = {
      id: String(db.nextId++),
      title: p.title,
      status: 'todo',
      labels: [],
      comments: [],
      createdAt: now
    }
    applyPatch(task, p)
    db.tasks.push(task)
    save(db)
    return view(task)
  },
  comments: (p) => find(load(), p.id).comments || [],
  addComment: (p) => {
    const db = load()
    const task = find(db, p.id)
    const comment = {
      id: String(Date.now()),
      author: process.env.USER || 'me',
      body: p.body,
      createdAt: new Date().toISOString()
    }
    task.comments = [...(task.comments || []), comment]
    save(db)
    return comment
  },
  fields: () => {
    const tasks = load().tasks
    return {
      statuses: STATUSES,
      people: [...new Set(tasks.map((t) => t.assignee?.name).filter(Boolean))].map((name) => ({
        id: name,
        name
      })),
      labels: [...new Set(tasks.flatMap((t) => t.labels || []))],
      priorities: ['high', 'medium', 'low']
    }
  }
}

const chunks = []
process.stdin.on('data', (chunk) => chunks.push(chunk))
process.stdin.on('end', () => {
  try {
    const { method, params } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const handler = handlers[method]
    if (!handler) {
      throw new Error(`Unknown method ${method}`)
    }
    process.stdout.write(JSON.stringify({ result: handler(params || {}) }))
  } catch (error) {
    process.stdout.write(JSON.stringify({ error: error.message }))
  }
})
