// Forca fork: the Tasks overview: goals, what needs you, what is blocked, in progress and next.
import { useState } from 'react'
import { ChevronDown, ChevronRight, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import {
  fleetTaskUri,
  type FleetTaskRef,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type { Progress } from '../../../../../shared/fleet/trackers/overview-types'
import {
  overviewSections,
  type OverviewFilter
} from '../../../../../shared/fleet/trackers/overview-sections'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { goalDot } from '../task-page/use-fleet-goals'
import { NONE } from '../task-page/FleetTaskFieldEditors'
import { useFleetOverview } from './use-fleet-overview'
import { useTaskWork, type OtherTrackerWork, type TaskWork } from './use-task-work'
import { OverviewTaskRow, WorkChip } from './OverviewTaskRow'

const UP_NEXT_SHOWN = 8
const EMPTY: FleetTaskSummary[] = []

function Section({
  title,
  count,
  startOpen = true,
  children
}: {
  title: string
  count: number
  startOpen?: boolean
  children: React.ReactNode
}): React.JSX.Element | null {
  const [open, setOpen] = useState(startOpen)
  if (count === 0) {
    return null
  }
  return (
    <section aria-label={title} className="space-y-1">
      <button
        type="button"
        className="flex items-center gap-1 text-sm font-medium text-foreground"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        {title}
        <span className="text-xs font-normal text-muted-foreground">{count}</span>
      </button>
      {open ? (
        <ul className="divide-y divide-border/50 rounded-md border border-border/50 bg-muted/30">
          {children}
        </ul>
      ) : null}
    </section>
  )
}

function GoalCard({
  goal,
  progress,
  selected,
  onClick
}: {
  goal: FleetGoal
  progress: Progress | undefined
  selected: boolean
  onClick: () => void
}): React.JSX.Element {
  const done = progress?.done ?? 0
  const total = progress?.total ?? 0
  const percent = total ? Math.round((done / total) * 100) : 0
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'flex w-56 shrink-0 flex-col gap-1.5 rounded-md border p-2.5 text-left',
        selected ? 'border-primary bg-accent' : 'border-border/60 hover:bg-accent/50'
      )}
      onClick={onClick}
    >
      <span className="flex items-center gap-1.5 text-sm text-foreground">
        <span className={cn('size-2 shrink-0 rounded-full', goalDot(goal))} />
        <span className="truncate">{goal.name}</span>
      </span>
      <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <span
          className={cn('block h-full rounded-full', goalDot(goal))}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="text-xs text-muted-foreground">
        {done} of {total} done{goal.targetDate ? ` · target ${goal.targetDate}` : ''}
      </span>
    </button>
  )
}

function OtherWorkRow({
  work,
  work: { worktree, item },
  statuses
}: {
  work: OtherTrackerWork
  statuses: TaskWork['statuses']
}): React.JSX.Element {
  const tracker = item.taskSourceContext?.providerIdentity
  const label = tracker?.provider === 'fleet' ? (tracker.adapter ?? 'tracker') : 'tracker'
  return (
    <li key={`${work.worktree.id}:${item.url}`} className="flex items-center gap-3 px-3 py-2">
      <span className="w-16 shrink-0 truncate font-mono text-xs text-muted-foreground">
        {item.identifier ?? ''}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{item.title}</span>
      <WorkChip worktree={worktree} status={statuses.get(worktree.id)} />
      <span className="hidden w-28 shrink-0 truncate text-right text-xs capitalize text-muted-foreground sm:block">
        {label.replace(/^custom:/, '')}
      </span>
    </li>
  )
}

export function FleetTaskOverview({
  client,
  onOpen
}: {
  client: FleetTrackersClient
  onOpen: (ref: FleetTaskRef) => void
}): React.JSX.Element {
  const { overview, error, loading } = useFleetOverview(client)
  const [filter, setFilter] = useState<OverviewFilter>({ goalId: null, projectId: null })
  const [allUpNext, setAllUpNext] = useState(false)
  const tasks = overview?.tasks ?? EMPTY
  const work = useTaskWork(tasks)
  const sections = overviewSections(tasks, filter, work.needsYou)
  const goals = overview?.goals ?? []
  const openGoals = goals.filter((goal) => !goal.done || goal.id === filter.goalId)
  const projectLabel = new Map(overview?.projects.map((p) => [p.id, p.label]) ?? [])
  // Asana and Custom tasks have no goal or project here, so a filter hides them.
  const other = filter.goalId || filter.projectId ? [] : work.other
  const otherNeedsYou = other.filter((w) => work.statuses.get(w.worktree.id) === 'permission')
  const otherWorking = other.filter((w) => work.statuses.get(w.worktree.id) !== 'permission')

  const row = (task: FleetTaskSummary): React.JSX.Element => (
    <OverviewTaskRow
      key={fleetTaskUri(task.ref)}
      task={task}
      project={projectLabel.get(task.ref.sourceId)}
      goal={goals.find((goal) => goal.id === task.planning?.goalId)}
      worktrees={work.byTask.get(fleetTaskUri(task.ref)) ?? []}
      statuses={work.statuses}
      onOpen={() => onOpen(task.ref)}
    />
  )
  const otherRow = (w: OtherTrackerWork): React.JSX.Element => (
    <OtherWorkRow key={`${w.worktree.id}:${w.item.url}`} work={w} statuses={work.statuses} />
  )
  const upNext = allUpNext ? sections.upNext : sections.upNext.slice(0, UP_NEXT_SHOWN)
  const nothing =
    !loading && tasks.length === 0 && other.length === 0 && !error && overview !== null

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-4 overflow-auto pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filter.goalId ?? NONE}
          onValueChange={(v) => setFilter({ ...filter, goalId: v === NONE ? null : v })}
        >
          <SelectTrigger size="sm" className="w-48" aria-label="Goal filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All goals</SelectItem>
            {goals.map((goal) => (
              <SelectItem key={goal.id} value={goal.id}>
                {goal.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filter.projectId ?? NONE}
          onValueChange={(v) => setFilter({ ...filter, projectId: v === NONE ? null : v })}
        >
          <SelectTrigger size="sm" className="w-48" aria-label="Project filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All projects</SelectItem>
            {overview?.projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {loading ? <LoaderCircle className="size-4 animate-spin text-muted-foreground" /> : null}
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
      </div>

      {openGoals.length > 0 ? (
        <div className="scrollbar-sleek flex gap-2 overflow-x-auto pb-1" aria-label="Goals">
          {openGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              progress={overview?.progress.goals[goal.id]}
              selected={filter.goalId === goal.id}
              onClick={() =>
                setFilter({ ...filter, goalId: filter.goalId === goal.id ? null : goal.id })
              }
            />
          ))}
        </div>
      ) : null}

      {nothing ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No Local tasks yet. Pick a project above and press New task.
        </p>
      ) : null}

      <Section title="Needs you" count={sections.needsYou.length + otherNeedsYou.length}>
        {sections.needsYou.map(row)}
        {otherNeedsYou.map(otherRow)}
      </Section>
      <Section title="Blocked" count={sections.blocked.length}>
        {sections.blocked.map(row)}
      </Section>
      <Section title="In progress" count={sections.inProgress.length + otherWorking.length}>
        {sections.inProgress.map(row)}
        {otherWorking.map(otherRow)}
      </Section>
      <Section title="In review" count={sections.inReview.length}>
        {sections.inReview.map(row)}
      </Section>
      <Section title="Up next" count={sections.upNext.length}>
        {upNext.map(row)}
        {sections.upNext.length > UP_NEXT_SHOWN ? (
          <li className="px-3 py-1.5">
            <Button variant="ghost" size="xs" onClick={() => setAllUpNext(!allUpNext)}>
              {allUpNext ? 'Show fewer' : `Show all ${sections.upNext.length}`}
            </Button>
          </li>
        ) : null}
      </Section>
      <Section title="Done this week" count={sections.doneRecently.length} startOpen={false}>
        {sections.doneRecently.map(row)}
      </Section>
    </div>
  )
}
