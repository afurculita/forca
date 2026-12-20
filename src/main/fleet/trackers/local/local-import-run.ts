// Forca fork: runs `orca fleet-tasks import` for one project: checks the whole file, then makes
// its features, then its tasks (fleet/plans/task-trackers.md, task-keys-features.md phase 2).
import type {
  LocalKeys,
  TaskImportFeature,
  TaskImportItem,
  TaskImportResult
} from '../../../../shared/fleet/trackers/tracker-types'
import { TrackerUserError } from '../tracker-adapter'
import { addGoalLog, listGoals, saveGoal, type ListRepos } from '../goals/goal-store'
import type { LocalTask } from './local-task-model'
import type { LocalTaskStore } from './local-task-stores'
import { planLocalImport, type LocalImportPlan } from './local-task-import'
import { planImportFeatures } from './local-import-features'

export type LocalImportRun = {
  sourceId: string
  items: readonly TaskImportItem[]
  features: readonly TaskImportFeature[]
  dryRun: boolean
  store: LocalTaskStore
  keys: LocalKeys
  ownerOf: (prefix: string) => string | null
  author: string
  /** Orca's projects, which decide where features are saved. */
  listRepos: ListRepos
}

function refuse(errors: string[]): never {
  throw new TrackerUserError(
    `Nothing was imported. Fix these and run it again:\n${errors.join('\n')}`
  )
}

export async function runLocalImport(run: LocalImportRun): Promise<TaskImportResult> {
  const needsGoals =
    run.features.length > 0 ||
    run.items.some((item) => item.goal !== undefined || item.feature !== undefined)
  const now = new Date().toISOString()
  const planWith = async (tasks: readonly LocalTask[]) => {
    const features = planImportFeatures(
      run.features,
      needsGoals ? await listGoals(run.listRepos) : [],
      run.sourceId,
      now,
      run.author
    )
    const plan: LocalImportPlan = planLocalImport({
      sourceId: run.sourceId,
      keys: run.keys,
      ownerOf: run.ownerOf,
      existing: tasks,
      items: run.items,
      goals: features.goals,
      features: features.byRef,
      now,
      author: run.author
    })
    return { features, plan, errors: [...features.errors, ...plan.errors] }
  }

  // Check everything before saving anything, features included.
  const first = await planWith(await run.store.list())
  if (first.errors.length) {
    refuse(first.errors)
  }
  const result = { dryRun: run.dryRun, features: first.features.result }
  if (run.dryRun) {
    return { ...result, tasks: first.plan.result }
  }
  for (const feature of first.features.toMake) {
    await saveGoal(run.listRepos, {
      name: feature.name,
      description: feature.description,
      kind: 'feature',
      projectId: run.sourceId
    })
  }
  // The new features now exist by name, so this plan links tasks to their real ids.
  const goals = needsGoals ? await listGoals(run.listRepos) : []
  let logs: ReturnType<typeof planImportFeatures>['logs'] = []
  const saved = await run.store.write((tasks) => {
    const features = planImportFeatures(run.features, goals, run.sourceId, now, run.author)
    logs = features.logs
    const plan = planLocalImport({
      sourceId: run.sourceId,
      keys: run.keys,
      ownerOf: run.ownerOf,
      existing: tasks,
      items: run.items,
      goals: features.goals,
      features: features.byRef,
      now,
      author: run.author
    })
    if (plan.errors.length) {
      refuse(plan.errors)
    }
    return { save: plan.tasks, result: { ...result, tasks: plan.result } }
  })
  // Feature logs go in once the tasks are saved, so a refused file adds no notes.
  for (const { goalId, notes } of logs) {
    await addGoalLog(run.listRepos, goalId, notes)
  }
  return saved
}
