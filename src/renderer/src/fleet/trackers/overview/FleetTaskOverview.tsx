// Forca fork: the Tasks overview: goals, what needs you, what is blocked, in progress and next.
import { useState } from 'react'
import { ArrowUpRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type {
  FleetTaskRef,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { goalsOfProject } from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetScopeRef } from '../../../../../shared/fleet/trackers/overview-types'
import type { OverviewFilter } from '../../../../../shared/fleet/trackers/overview-sections'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { goalDot } from '../task-page/use-fleet-goals'
import { NONE } from '../task-page/FleetTaskFieldEditors'
import { useFleetOverview } from './use-fleet-overview'
import { useTaskWork } from './use-task-work'
import { OverviewSectionList } from './OverviewSectionList'
import { ProgressCard } from './ProgressCard'
import { workLeft, type WorkLeft } from '../../../../../shared/fleet/trackers/work-kinds'

const EMPTY: FleetTaskSummary[] = []

/** "1 decision · target 2027-01-31": what needs the user first, then the date. */
function goalCardExtra(target: string | null, left: WorkLeft): string | undefined {
  const parts = [
    left.decision ? `${left.decision} decision${left.decision === 1 ? '' : 's'}` : null,
    left.verify ? `${left.verify} to verify` : null,
    target ? `target ${target}` : null
  ].filter((part): part is string => part !== null)
  return parts.length ? parts.join(' · ') : undefined
}

function matches(task: FleetTaskSummary, filter: OverviewFilter): boolean {
  return (
    (!filter.projectId || task.ref.sourceId === filter.projectId) &&
    (!filter.goalId || task.planning?.goalId === filter.goalId)
  )
}

export function FleetTaskOverview({
  client,
  onOpen,
  onOpenScope,
  projectId
}: {
  client: FleetTrackersClient
  onOpen: (ref: FleetTaskRef) => void
  onOpenScope: (scope: FleetScopeRef) => void
  /** One project only, with no project picker: a workspace's Tasks tab (FOR-543). */
  projectId?: string
}): React.JSX.Element {
  const { overview, error, loading } = useFleetOverview(client)
  const [picked, setFilter] = useState<OverviewFilter>({ goalId: null, projectId: null })
  const filter = projectId ? { ...picked, projectId } : picked
  const tasks = overview?.tasks ?? EMPTY
  const work = useTaskWork(tasks)
  const goals = goalsOfProject(overview?.goals ?? [], projectId ?? null)
  const projects = (overview?.projects ?? []).filter(
    (project) => !projectId || project.id === projectId
  )
  const openGoals = goals.filter((goal) => !goal.done)
  const goalTasks = (goalId: string) => tasks.filter((task) => task.planning?.goalId === goalId)
  const projectLabel = new Map(projects.map((p) => [p.id, p.label]))
  // Asana and Custom tasks have no goal or project here, so a filter hides them.
  const filtered = filter.goalId || filter.projectId
  const shown = filtered ? tasks.filter((task) => matches(task, filter)) : tasks
  const nothing =
    !loading && tasks.length === 0 && work.other.length === 0 && !error && overview !== null

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-4 overflow-auto pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filter.goalId ?? NONE}
          onValueChange={(v) => setFilter({ ...filter, goalId: v === NONE ? null : v })}
        >
          <SelectTrigger size="sm" className="w-48" aria-label="Plan filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All plans and features</SelectItem>
            {goals.map((goal) => (
              <SelectItem key={goal.id} value={goal.id}>
                {goal.done ? `${goal.name} (done)` : goal.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filter.goalId ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => filter.goalId && onOpenScope({ kind: 'goal', id: filter.goalId })}
          >
            <ArrowUpRight />
            Goal page
          </Button>
        ) : null}
        {projectId ? null : (
          <Select
            value={filter.projectId ?? NONE}
            onValueChange={(v) => setFilter({ ...filter, projectId: v === NONE ? null : v })}
          >
            <SelectTrigger size="sm" className="w-48" aria-label="Project filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>All projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {filter.projectId && !projectId ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              filter.projectId && onOpenScope({ kind: 'project', id: filter.projectId })
            }
          >
            <ArrowUpRight />
            Project page
          </Button>
        ) : null}
        {loading ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
      </div>

      {openGoals.length > 0 || projects.length > 1 ? (
        <div
          className="scrollbar-sleek flex gap-2 overflow-x-auto pb-1"
          aria-label="Plans, features and projects"
        >
          {openGoals.map((goal) => (
            <ProgressCard
              key={goal.id}
              name={goal.name}
              dotClass={goalDot(goal)}
              progress={overview?.progress.goals[goal.id]}
              extra={goalCardExtra(goal.targetDate, workLeft(goalTasks(goal.id)))}
              onClick={() => onOpenScope({ kind: 'goal', id: goal.id })}
            />
          ))}
          {projects.length > 1
            ? projects.map((project) => (
                <ProgressCard
                  key={project.id}
                  name={project.label}
                  dotClass="bg-muted-foreground"
                  progress={overview?.progress.projects[project.id]}
                  extra="project"
                  onClick={() => onOpenScope({ kind: 'project', id: project.id })}
                />
              ))
            : null}
        </div>
      ) : null}

      {nothing ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {projectId
            ? 'No Local tasks in this project yet. Press New to add one.'
            : 'No Local tasks yet. Pick a project above and press New task.'}
        </p>
      ) : null}

      <OverviewSectionList
        tasks={shown}
        goals={goals}
        projectLabel={projectLabel}
        work={work}
        other={filtered ? [] : work.other}
        doneTitle="Done this week"
        onOpen={(task) => onOpen(task.ref)}
      />
    </div>
  )
}
