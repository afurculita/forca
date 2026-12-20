// Forca fork: where goals are saved. A project's goals are Markdown files in its task folder
// (goal-files.ts); goals of projects that keep tasks in app data, and goals for every project,
// are in ~/.orca/fleet-trackers/goals.json (fleet/plans/task-projects.md).
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { writeFileAtomic } from '../atomic-write'
import { fleetTrackersDir, readTrackersConfig } from '../tracker-config-store'
import { TrackerUserError } from '../tracker-adapter'
import {
  GOALS_FOLDER,
  goalFileName,
  normalizeGoal,
  readGoalFolder,
  serializeGoalMarkdown,
  type GoalFile
} from './goal-files'
import { placeFor, type LocalTaskPlace } from '../local/local-task-place'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { FleetGoal } from '../../../../shared/fleet/trackers/goal-types'

export type ListRepos = () => readonly Repo[]

/**
 * Version 2 files have goals with projects (fleet/plans/task-keys-features.md, phase 2). Goals
 * read from version 1 get their project once, from their tasks (`assignGoalProjects`).
 */
export const VERSION = 2

const goalsPath = () => join(fleetTrackersDir(), 'goals.json')

type GoalsFile = { version: number; goals: FleetGoal[] }

async function readGoalsFile(): Promise<GoalsFile> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(goalsPath(), 'utf8'))
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null
    if (code === 'ENOENT') {
      return { version: VERSION, goals: [] }
    }
    throw new TrackerUserError(`Could not read ${goalsPath()}: ${String(error)}`)
  }
  const file = jsonRecord(raw)
  const goals = file?.goals
  return {
    version: typeof file?.version === 'number' ? file.version : 1,
    goals: Array.isArray(goals)
      ? goals.map(normalizeGoal).filter((goal): goal is FleetGoal => goal !== null)
      : []
  }
}

/** True while goals from before projects still wait for theirs. */
export async function goalsNeedProjects(): Promise<boolean> {
  const file = await readGoalsFile()
  return file.version < VERSION && file.goals.length > 0
}

// One change at a time, so two quick edits never overwrite each other.
let queue: Promise<unknown> = Promise.resolve()
export function serialized<T>(run: () => Promise<T>): Promise<T> {
  const next = queue.then(run, run)
  queue = next.catch(() => undefined)
  return next
}

async function writeGoalsFile(goals: FleetGoal[], version: number): Promise<void> {
  await writeFileAtomic(goalsPath(), `${JSON.stringify({ version, goals }, null, 2)}\n`)
}

/** A project's goals folder: `<task folder>/goals`. */
const goalsDirOf = (place: Extract<LocalTaskPlace, { kind: 'repo' }>) =>
  join(place.dir, GOALS_FOLDER)

/** Every project whose tasks live in a folder, with the folder its goals go in. */
async function goalFolders(listRepos: ListRepos): Promise<Map<string, string>> {
  const config = await readTrackersConfig()
  const folders = new Map<string, string>()
  const taken = new Set<string>()
  for (const repo of listRepos()) {
    const place = await placeFor(repo, config)
    const dir = place.kind === 'repo' ? goalsDirOf(place) : null
    if (dir && !taken.has(dir)) {
      taken.add(dir)
      folders.set(repo.id, dir)
    }
  }
  return folders
}

/** Everything as read, so a write changes only the files whose text changed. */
export type GoalsSnapshot = {
  file: GoalsFile
  folders: Map<string, string>
  files: GoalFile[]
  goals: FleetGoal[]
}

export async function readSnapshot(listRepos: ListRepos): Promise<GoalsSnapshot> {
  const file = await readGoalsFile()
  const folders = await goalFolders(listRepos)
  const files = (
    await Promise.all([...folders].map(([projectId, dir]) => readGoalFolder(dir, projectId)))
  ).flat()
  // A goal in both places (a move cut short) is the folder's.
  const inFolders = new Set(files.map((entry) => entry.goal.id))
  const goals = [
    ...file.goals.filter((goal) => !inFolders.has(goal.id)),
    ...files.map((entry) => entry.goal)
  ]
  return { file, folders, files, goals }
}

export async function listGoals(listRepos: ListRepos): Promise<FleetGoal[]> {
  return (await readSnapshot(listRepos)).goals
}

/**
 * Saves each goal where it belongs: in its project's folder when the project keeps tasks in
 * one, else in goals.json. Folders are written first, so a failure part way never loses a goal.
 */
export async function writeGoals(
  snapshot: GoalsSnapshot,
  goals: FleetGoal[],
  version = snapshot.file.version
): Promise<void> {
  const wanted = new Map<string, string>()
  const inApp: FleetGoal[] = []
  for (const goal of goals) {
    const dir = goal.projectId ? snapshot.folders.get(goal.projectId) : undefined
    if (dir) {
      wanted.set(join(dir, goalFileName(goal)), serializeGoalMarkdown(goal))
    } else {
      inApp.push(goal)
    }
  }
  const had = new Map(snapshot.files.map((entry) => [entry.path, entry.text]))
  for (const [path, fileText] of wanted) {
    if (had.get(path) !== fileText) {
      await writeFileAtomic(path, fileText)
    }
  }
  for (const path of had.keys()) {
    if (!wanted.has(path)) {
      await rm(path, { force: true })
    }
  }
  if (
    version !== snapshot.file.version ||
    JSON.stringify(inApp) !== JSON.stringify(snapshot.file.goals)
  ) {
    await writeGoalsFile(inApp, version)
  }
}

/**
 * Moves goals saved in goals.json before projects kept them into their project's folder.
 * Returns how many moved; nothing is written when none need to.
 */
export function settleGoalFolders(listRepos: ListRepos): Promise<number> {
  return serialized(async () => {
    const snapshot = await readSnapshot(listRepos)
    const moving = snapshot.file.goals.filter(
      (goal) => goal.projectId !== null && snapshot.folders.has(goal.projectId)
    ).length
    if (moving) {
      await writeGoals(snapshot, snapshot.goals)
    }
    return moving
  })
}

/**
 * When a project's tasks move (local-store-change.ts), its goals move along, unless the new
 * place already has goals of the project (a folder cloned with the repo): then both sets stay,
 * like its tasks. Returns how many moved.
 */
export function moveProjectGoals(
  repoId: string,
  from: LocalTaskPlace,
  to: LocalTaskPlace
): Promise<number> {
  return serialized(async () => {
    const file = await readGoalsFile()
    const inApp = file.goals.filter((goal) => goal.projectId === repoId)
    const read = async (place: LocalTaskPlace) =>
      place.kind === 'repo' ? await readGoalFolder(goalsDirOf(place), repoId) : null
    const fromFiles = await read(from)
    const toFiles = await read(to)
    const moving = fromFiles ? fromFiles.map((entry) => entry.goal) : inApp
    if (!moving.length || (toFiles ? toFiles.length : inApp.length) > 0) {
      return 0
    }
    if (to.kind === 'repo') {
      for (const goal of moving) {
        await writeFileAtomic(join(goalsDirOf(to), goalFileName(goal)), serializeGoalMarkdown(goal))
      }
    } else {
      await writeGoalsFile([...file.goals, ...moving], file.version)
    }
    if (fromFiles) {
      for (const entry of fromFiles) {
        await rm(entry.path, { force: true })
      }
    } else {
      await writeGoalsFile(
        file.goals.filter((goal) => goal.projectId !== repoId),
        file.version
      )
    }
    return moving.length
  })
}
