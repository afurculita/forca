// Forca fork: one goal's or project's page: progress, counts by status, and its own overview,
// list and board (fleet/plans/task-projects.md, phase 4).
import { useState } from 'react'
import { ArrowLeft, LoaderCircle, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import type {
  FleetTask,
  FleetTaskRef,
  FleetTaskSummary,
  TaskStatusCategory
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetScopeRef, Progress } from '../../../../../shared/fleet/trackers/overview-types'
import { byUrgency } from '../../../../../shared/fleet/trackers/overview-sections'
import { statusRank } from '../../../../../shared/fleet/trackers/fleet-auto-status'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { FleetViewToggle, type FleetTaskView } from '../task-page/FleetTaskToolbar'
import { CATEGORY_DOT, FleetTaskList, type TaskListData } from '../task-page/FleetTaskList'
import { FleetTaskBoard } from '../task-page/FleetTaskBoard'
import { FleetTaskCreateDialog } from '../task-page/FleetTaskCreateDialog'
import { forgetFleetTaskFields, useFleetTaskFields } from '../task-page/use-fleet-task-fields'
import { goalDot, useFleetGoals } from '../task-page/use-fleet-goals'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'
import { OverviewSectionList } from '../overview/OverviewSectionList'
import { ProgressBar } from '../overview/ProgressCard'
import { useTaskWork } from '../overview/use-task-work'
import { GoalEditor } from './GoalEditor'
import { GoalLog } from './GoalLog'
import { GoalFeatureLine } from './GoalFeatureLine'
import { GoalApprovalBox } from '../sidebar/GoalApprovalBox'
import { isDraftGoal, isFeature } from '../../../../../shared/fleet/trackers/goal-types'
import { WorkTree } from './WorkTree'
import { workLeft, workLeftText } from '../../../../../shared/fleet/trackers/work-kinds'
import { useFleetScope } from './use-fleet-scope'

const EMPTY: FleetTaskSummary[] = []
const FIELDS_CAPABILITY = ['fields'] as const

type StatusCount = { label: string; category: TaskStatusCategory; rank: number; count: number }

/** How many tasks sit in each status, in workflow order. */
function statusCounts(tasks: readonly FleetTaskSummary[]): StatusCount[] {
  const counts = new Map<string, StatusCount>()
  for (const task of tasks) {
    const label = task.status?.label ?? 'No status'
    const entry = counts.get(label) ?? {
      label,
      category: task.status?.category ?? 'todo',
      rank: statusRank(task.status),
      count: 0
    }
    entry.count += 1
    counts.set(label, entry)
  }
  return [...counts.values()].sort((a, b) => a.rank - b.rank)
}

/** Open tasks first, most urgent at the top; done ones after, latest first. */
function listOrder(tasks: readonly FleetTaskSummary[]): FleetTaskSummary[] {
  const done = (task: FleetTaskSummary) => task.status?.category === 'done'
  return [
    ...tasks.filter((task) => !done(task)).sort(byUrgency),
    ...tasks.filter(done).sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  ]
}

export function FleetScopePage({
  client,
  scope,
  onBack,
  onOpen,
  onOpenScope,
  onStart
}: {
  client: FleetTrackersClient
  scope: FleetScopeRef
  onBack: () => void
  /** Opens another goal's page, like a plan's feature. */
  onOpenScope: (scope: FleetScopeRef) => void
  onOpen: (ref: FleetTaskRef) => void
  onStart: (task: FleetTaskSummary | FleetTask) => void
}): React.JSX.Element {
  const { data, error, loading } = useFleetScope(client, scope)
  const goals = useFleetGoals(client)
  const [view, setView] = useState<FleetTaskView>('overview')
  const [creating, setCreating] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)
  const tasks = data?.tasks ?? EMPTY
  const work = useTaskWork(tasks)
  const projects = data?.projects ?? []
  const projectLabel = new Map(projects.map((p) => [p.id, p.label]))
  const goal = scope.kind === 'goal' ? goals.find((g) => g.id === scope.id) : undefined
  const isProject = scope.kind === 'project'
  const noun = goal && isFeature(goal) ? 'feature' : 'plan'
  // Local projects share one set of statuses, so any of the page's projects gives the board columns.
  const fieldsSource = isProject ? scope.id : (tasks[0]?.ref.sourceId ?? null)
  const fields = useFleetTaskFields(client, 'local', fieldsSource, FIELDS_CAPABILITY)
  const progress: Progress = {
    done: tasks.filter((task) => task.status?.category === 'done').length,
    total: tasks.length
  }

  const listData: TaskListData = {
    tasks: listOrder(tasks),
    client,
    planning: true,
    error: null,
    loading,
    hasMore: false,
    loadMore: () => undefined,
    emptyText: isProject ? 'No tasks in this project yet.' : `No tasks in this ${noun} yet.`
  }

  const moveTask = async (task: FleetTaskSummary, statusId: string): Promise<void> => {
    setMoveError(null)
    try {
      await client.update(task.ref, { statusId })
      notifyFleetTasksChanged()
    } catch (caught) {
      setMoveError(errorText(caught))
      throw caught
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" aria-label="Back to tasks" onClick={onBack}>
          <ArrowLeft />
          Tasks
        </Button>
        <span className="text-xs text-muted-foreground">
          {isProject ? 'Project' : noun === 'feature' ? 'Feature' : 'Plan'}
        </span>
        {loading ? <LoaderCircle className="size-4 animate-spin text-muted-foreground" /> : null}
        <span className="flex-1" />
        <FleetViewToggle view={view} onChange={setView} tree />
        {isProject ? (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus />
            New task
          </Button>
        ) : null}
      </div>

      {goal ? (
        <>
          <GoalEditor client={client} goal={goal} tasks={tasks} onDeleted={onBack} />
          <GoalFeatureLine goal={goal} goals={goals} onOpenScope={onOpenScope} />
          {isDraftGoal(goal) && !goal.done ? <GoalApprovalBox client={client} goal={goal} /> : null}
        </>
      ) : (
        <h2 className="text-lg font-semibold text-foreground">
          {isProject ? (projectLabel.get(scope.id) ?? 'Project') : 'Unknown plan'}
        </h2>
      )}

      <div className="max-w-xl space-y-1.5">
        <ProgressBar progress={progress} barClass={goal ? goalDot(goal) : 'bg-primary/60'} />
        <p className="text-xs text-muted-foreground">
          {progress.done} of {progress.total} done
          {goal?.targetDate ? ` · target ${goal.targetDate}` : ''}
        </p>
        {tasks.length ? (
          <p className="text-sm text-foreground" aria-label="Work left">
            <span className="text-muted-foreground">Left: </span>
            {workLeftText(workLeft(tasks))}
          </p>
        ) : null}
        <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Tasks by status">
          {statusCounts(tasks).map((entry) => (
            <li
              key={entry.label}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span className={cn('size-2 rounded-full', CATEGORY_DOT[entry.category])} />
              {entry.label}
              <span className="text-foreground">{entry.count}</span>
            </li>
          ))}
        </ul>
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {moveError ? <p className="text-xs text-destructive">{moveError}</p> : null}

      {view === 'overview' ? (
        <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-4 overflow-auto pb-4">
          {data && tasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{listData.emptyText}</p>
          ) : null}
          <OverviewSectionList
            tasks={tasks}
            goals={goals}
            projectLabel={projectLabel}
            work={work}
            doneTitle="Done"
            onOpen={(task) => onOpen(task.ref)}
          />
          {goal ? <GoalLog client={client} goal={goal} /> : null}
        </div>
      ) : null}
      {view === 'tree' ? (
        <WorkTree
          tasks={tasks}
          emptyText={listData.emptyText}
          onOpen={(task) => onOpen(task.ref)}
        />
      ) : null}
      {view === 'list' ? (
        <FleetTaskList data={listData} onOpen={(task) => onOpen(task.ref)} onStart={onStart} />
      ) : null}
      {view === 'board' ? (
        <FleetTaskBoard
          data={listData}
          fields={fields}
          canMove
          onOpen={(task) => onOpen(task.ref)}
          onStart={onStart}
          onMove={moveTask}
        />
      ) : null}

      {isProject ? (
        <FleetTaskCreateDialog
          open={creating}
          onOpenChange={setCreating}
          client={client}
          adapter="local"
          sourceId={scope.id}
          sourceLabel={projectLabel.get(scope.id) ?? ''}
          fields={fields}
          planning
          onCreated={(task) => {
            setCreating(false)
            forgetFleetTaskFields()
            notifyFleetTasksChanged()
            onOpen(task.ref)
          }}
        />
      ) : null}
    </div>
  )
}
