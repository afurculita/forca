// Forca fork: the overview's sections (needs you, blocked, in progress, in review, up next, done),
// shared by the Tasks overview and each goal and project page.
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { overviewSections } from '../../../../../shared/fleet/trackers/overview-sections'
import type { OtherTrackerWork, TaskWork } from './use-task-work'
import { OverviewTaskRow, WorkChip } from './OverviewTaskRow'

const UP_NEXT_SHOWN = 8
const NO_FILTER = { goalId: null, projectId: null }
const NO_OTHER_WORK: readonly OtherTrackerWork[] = []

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

function OtherWorkRow({
  work: { worktree, item },
  statuses
}: {
  work: OtherTrackerWork
  statuses: TaskWork['statuses']
}): React.JSX.Element {
  const tracker = item.taskSourceContext?.providerIdentity
  const label = tracker?.provider === 'fleet' ? (tracker.adapter ?? 'tracker') : 'tracker'
  return (
    <li className="flex items-center gap-3 px-3 py-2">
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

export function OverviewSectionList({
  tasks,
  goals,
  projectLabel,
  work,
  other = NO_OTHER_WORK,
  doneTitle,
  onOpen
}: {
  tasks: readonly FleetTaskSummary[]
  goals: readonly FleetGoal[]
  projectLabel: ReadonlyMap<string, string>
  work: TaskWork
  /** Asana and Custom work linked to workspaces; only the unfiltered overview shows it. */
  other?: readonly OtherTrackerWork[]
  doneTitle: string
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const [allUpNext, setAllUpNext] = useState(false)
  const sections = overviewSections(tasks, NO_FILTER, work.needsYou)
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
      onOpen={() => onOpen(task)}
    />
  )
  const otherRow = (w: OtherTrackerWork): React.JSX.Element => (
    <OtherWorkRow key={`${w.worktree.id}:${w.item.url}`} work={w} statuses={work.statuses} />
  )
  const upNext = allUpNext ? sections.upNext : sections.upNext.slice(0, UP_NEXT_SHOWN)

  return (
    <>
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
      <Section title={doneTitle} count={sections.doneRecently.length} startOpen={false}>
        {sections.doneRecently.map(row)}
      </Section>
    </>
  )
}
