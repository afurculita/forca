// Forca fork: a goal's log, dated notes on how a plan or feature went. Like a task's comments,
// but for the goal itself, and saved with it (goal-saving.ts).
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import { laterTime } from '../../../../shared/fleet/trackers/task-time'
import type { FleetGoal, GoalLogEntry } from '../../../../shared/fleet/trackers/goal-types'

/** A note to add; `at` (a full ISO time) keeps when it was first written. */
export type GoalLogNote = { body: string; author: string; at?: string }

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

/** Reads a goal's log from the file, which people may edit by hand; oldest first. */
export function normalizeGoalLog(value: unknown): GoalLogEntry[] {
  const list = Array.isArray(value) ? value : []
  const epoch = new Date(0).toISOString()
  return list
    .flatMap((item) => {
      const raw = jsonRecord(item)
      const id = text(raw?.id)
      const body = text(raw?.body)
      return raw && id && body
        ? [
            {
              id,
              body,
              author: text(raw.author) ?? 'unknown',
              createdAt: text(raw.createdAt) ?? epoch
            }
          ]
        : []
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/**
 * True when the log already has this note: the same text at the same time, or the same text
 * when the note has no time. So running an import file twice adds nothing.
 */
export function hasGoalLogNote(log: readonly GoalLogEntry[], note: GoalLogNote): boolean {
  const body = note.body.trim()
  return log.some(
    (entry) => entry.body.trim() === body && (!note.at || entry.createdAt === note.at)
  )
}

/**
 * The goal with the notes added in time order (notes at the same time keep their order). A dated
 * note moves the goal's last change only forward; an undated one is now.
 */
export function addGoalLogNotes(
  goal: FleetGoal,
  notes: readonly GoalLogNote[],
  now: string
): { goal: FleetGoal; added: GoalLogEntry[] } {
  const stamp = Date.now().toString(36)
  const added = notes.map((note, index) => ({
    id: `l${goal.log.length + index + 1}-${stamp}`,
    author: note.author,
    body: note.body.trim(),
    createdAt: note.at ?? now
  }))
  if (!added.length) {
    return { goal, added }
  }
  const log = [...goal.log, ...added].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const updatedAt = added.reduce(
    (latest, entry, index) => (notes[index].at ? laterTime(latest, entry.createdAt) : now),
    goal.updatedAt
  )
  return { goal: { ...goal, log, updatedAt }, added }
}
