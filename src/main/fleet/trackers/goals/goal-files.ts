// Forca fork: a project's goals (its features and plans) as Markdown files next to its tasks, in
// `<task folder>/goals/`, so git keeps them, and their logs, with the code. Goals of a project
// that keeps its tasks in app data, and goals for every project, stay in goals.json.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { normalizeGoalLog } from './goal-log'
import { parseNotesFile, serializeNotesFile } from '../local/local-task-markdown'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  GOAL_APPROVALS,
  GOAL_COLORS,
  GOAL_HORIZONS,
  GOAL_KINDS,
  type FleetGoal
} from '../../../../shared/fleet/trackers/goal-types'

/** The folder inside a project's task folder that holds its goals. */
export const GOALS_FOLDER = 'goals'

/** A goal file as read: where it is, its text (to skip writes that change nothing), the goal. */
export type GoalFile = { path: string; text: string; goal: FleetGoal }

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

/** Reads one goal from goals.json or a goal file, which people may edit by hand. */
export function normalizeGoal(value: unknown): FleetGoal | null {
  const raw = jsonRecord(value)
  const id = text(raw?.id)
  const name = text(raw?.name)
  if (!raw || !id || !name) {
    return null
  }
  const epoch = new Date(0).toISOString()
  const color = text(raw.color)
  const targetDate = text(raw.targetDate)
  const horizon = GOAL_HORIZONS.find((known) => known === raw.horizon)
  const order = typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : null
  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description : '',
    color: GOAL_COLORS.find((known) => known === color) ?? null,
    targetDate: targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : null,
    done: raw.done === true,
    approval: GOAL_APPROVALS.find((known) => known === raw.approval) ?? 'approved',
    planChat: text(raw.planChat),
    sentBack: text(raw.sentBack),
    kind: GOAL_KINDS.find((known) => known === raw.kind) ?? 'plan',
    projectId: text(raw.projectId),
    featureId: raw.kind === 'feature' ? null : text(raw.featureId),
    log: normalizeGoalLog(raw.log),
    // Left out when unset, so goals saved before these fields keep their exact text.
    ...(horizon ? { horizon } : {}),
    ...(order !== null ? { order } : {}),
    createdAt: text(raw.createdAt) ?? epoch,
    updatedAt: text(raw.updatedAt) ?? text(raw.createdAt) ?? epoch
  }
}

/**
 * The project is left out: it is the project whose folder holds the file, and Orca's project
 * ids differ from one machine to the next.
 */
export function serializeGoalMarkdown(goal: FleetGoal): string {
  const front = {
    id: goal.id,
    name: goal.name,
    kind: goal.kind,
    feature: goal.featureId,
    color: goal.color,
    target_date: goal.targetDate,
    done: goal.done,
    approval: goal.approval,
    plan_chat: goal.planChat,
    sent_back: goal.sentBack,
    ...(goal.horizon ? { horizon: goal.horizon } : {}),
    ...(goal.order !== undefined ? { order: goal.order } : {}),
    created: goal.createdAt,
    updated: goal.updatedAt
  }
  return serializeNotesFile(front, goal.description, goal.log)
}

export function parseGoalMarkdown(fileText: string, projectId: string): FleetGoal | null {
  const { front, description, notes } = parseNotesFile(fileText)
  return normalizeGoal({
    id: front.id,
    name: front.name,
    kind: front.kind,
    featureId: front.feature,
    color: front.color,
    targetDate: front.target_date,
    done: front.done,
    approval: front.approval,
    planChat: front.plan_chat,
    sentBack: front.sent_back,
    horizon: front.horizon,
    order: front.order,
    createdAt: front.created,
    updatedAt: front.updated,
    description,
    log: notes,
    projectId
  })
}

/** `billing-g-1a2b3c4d.md`: the name to find it, the id so two goals never share a file. */
export function goalFileName(goal: Pick<FleetGoal, 'id' | 'name'>): string {
  const slug = goal.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return `${slug ? `${slug}-` : ''}${goal.id}.md`
}

/** Every goal file in `dir`; a missing folder has none. */
export async function readGoalFolder(dir: string, projectId: string): Promise<GoalFile[]> {
  let names: string[]
  try {
    names = await readdir(dir)
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return []
    }
    throw error
  }
  const files: GoalFile[] = []
  for (const name of names.filter((n) => n.endsWith('.md')).sort()) {
    const path = join(dir, name)
    const fileText = await readFile(path, 'utf8').catch(() => null)
    const goal = fileText === null ? null : parseGoalMarkdown(fileText, projectId)
    if (fileText !== null && goal) {
      files.push({ path, text: fileText, goal })
    }
  }
  return files
}
