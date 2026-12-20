// Forca fork: the features an import file brings (fleet/plans/task-keys-features.md, phase 2).
// A feature already in the project, by name, is reused, so running an import twice makes no copies.
import type { TaskImportFeature } from '../../../../shared/fleet/trackers/tracker-types'
import { goalsOfProject, type FleetGoal } from '../../../../shared/fleet/trackers/goal-types'
import { parseTaskTime } from '../../../../shared/fleet/trackers/task-time'
import { hasGoalLogNote, type GoalLogNote } from '../goals/goal-log'

export type ImportFeatures = {
  /** Features to make, with stand-in ids until they are saved. */
  toMake: { stand: string; name: string; description: string }[]
  /** The goals a task may name: the project's goals plus the features to make. */
  goals: FleetGoal[]
  /** A file key, feature name (lower case) or id → the feature's goal id. */
  byRef: Map<string, string>
  result: { name: string; created: boolean; log: number }[]
  /** Log notes to add, by the feature's goal id or stand-in id; only notes not there yet. */
  logs: { goalId: string; notes: GoalLogNote[] }[]
  errors: string[]
}

const norm = (value: string) => value.trim().toLowerCase()

export function planImportFeatures(
  entries: readonly TaskImportFeature[],
  allGoals: readonly FleetGoal[],
  projectId: string,
  now: string,
  author: string
): ImportFeatures {
  const goals = goalsOfProject(allGoals, projectId)
  const byRef = new Map<string, string>()
  for (const goal of goals.filter((g) => g.kind === 'feature')) {
    byRef.set(goal.id, goal.id)
    byRef.set(norm(goal.name), goal.id)
  }
  const toMake: ImportFeatures['toMake'] = []
  const result: ImportFeatures['result'] = []
  const errors: string[] = []
  const logs: ImportFeatures['logs'] = []
  const made: FleetGoal[] = []
  const keys = new Set<string>()
  const seen = new Set<string>()
  entries.forEach((entry, index) => {
    const key = entry.key?.trim()
    if (key && keys.has(key)) {
      errors.push(`Feature ${index + 1}: key "${key}" is used by another feature too.`)
      return
    }
    const plan = goals.find((g) => g.kind !== 'feature' && norm(g.name) === norm(entry.name))
    if (plan) {
      errors.push(`Feature ${index + 1}: "${entry.name}" is already a plan in this project.`)
      return
    }
    let id = byRef.get(norm(entry.name))
    if (id && seen.has(id)) {
      errors.push(`Feature ${index + 1}: "${entry.name}" is listed twice.`)
      return
    }
    if (!id) {
      id = `new-feature-${index + 1}`
      toMake.push({ stand: id, name: entry.name.trim(), description: entry.description ?? '' })
      made.push({
        id,
        name: entry.name.trim(),
        description: entry.description ?? '',
        color: null,
        targetDate: null,
        done: false,
        approval: 'approved',
        planChat: null,
        sentBack: null,
        kind: 'feature',
        projectId,
        featureId: null,
        log: [],
        createdAt: now,
        updatedAt: now
      })
      byRef.set(norm(entry.name), id)
    }
    seen.add(id)
    if (key) {
      keys.add(key)
      byRef.set(key, id)
    }
    const known = goals.find((goal) => goal.id === id)?.log ?? []
    const notes: GoalLogNote[] = []
    ;(entry.log ?? []).forEach((note, at) => {
      const time = note.at?.trim() ? parseTaskTime(note.at) : undefined
      if (time === null) {
        errors.push(
          `Feature ${index + 1}, log note ${at + 1}: at "${note.at}" is not a date (use 2025-03-14 or 2025-03-14T09:30:00Z).`
        )
        return
      }
      const add = { body: note.body, author: note.author?.trim() || author, at: time }
      const twice = notes.some((n) => n.body.trim() === add.body.trim() && n.at === add.at)
      if (!twice && !hasGoalLogNote(known, add)) {
        notes.push(add)
      }
    })
    if (notes.length) {
      logs.push({ goalId: id, notes })
    }
    result.push({
      name: entry.name.trim(),
      created: id.startsWith('new-feature-'),
      log: notes.length
    })
  })
  return { toMake, goals: [...goals, ...made], byRef, result, logs, errors }
}
