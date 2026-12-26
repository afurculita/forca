// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Roadmap"): the list. Per feature a header,
// then one line per plan with its phases spelled out as steps and its horizon on the right.
import { Fragment } from 'react'
import type React from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { isDraftGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type { RoadmapPlan } from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { PhaseState } from '../../ui/task-glyphs'
import { HorizonPill, OpenWorkPills } from '../../ui/plan-pills'
import {
  byHorizon,
  listShows,
  phaseName,
  phaseSteps,
  signalsOf,
  type ListFilter,
  type PhaseStep,
  type PlanSignals,
  type RoadmapRow
} from './roadmap-model'

export function RoadmapList({
  rows,
  filter,
  signals,
  narrow,
  phasesOf,
  onOpen
}: {
  rows: RoadmapRow[]
  filter: ListFilter
  signals: Map<string, PlanSignals>
  narrow: boolean
  phasesOf: (plan: RoadmapPlan) => PhaseState[]
  onOpen: (goalId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const groups = rows
    .map((row) => ({ row, plans: byHorizon(row.plans.filter((p) => listShows(p, filter))) }))
    .filter((group) => group.plans.length > 0)
  if (groups.length === 0) {
    return (
      <p className="p-2 text-sm text-muted-foreground">
        {t('fleet.tasksTab.roadmap.noMatch', 'No plans match this filter.')}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2.5" data-forca-roadmap-list>
      {groups.map(({ row, plans }) => {
        const done = row.plans.filter((plan) => plan.column === 'done').length
        return (
          <section key={row.key} aria-label={row.feature?.name}>
            <div className="flex items-baseline gap-2 px-2 py-1.5 text-sm font-semibold">
              <span className={cn('truncate', !row.feature && 'text-muted-foreground')}>
                {row.feature?.name ?? t('fleet.tasksTab.roadmap.noFeature', 'No feature')}
              </span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">
                {t('fleet.tasksTab.roadmap.openDone', '{{open}} open · {{done}} done', {
                  open: row.plans.length - done,
                  done
                })}
              </span>
            </div>
            {plans.map((plan) => (
              <ListRow
                key={plan.goal.id}
                plan={plan}
                phases={phasesOf(plan)}
                signals={signalsOf(signals, plan.goal.id)}
                narrow={narrow}
                onOpen={() => onOpen(plan.goal.id)}
              />
            ))}
          </section>
        )
      })}
    </div>
  )
}

function ListRow({
  plan,
  phases,
  signals,
  narrow,
  onOpen
}: {
  plan: RoadmapPlan
  phases: PhaseState[]
  signals: PlanSignals
  narrow: boolean
  onOpen: () => void
}): React.JSX.Element {
  const draft = isDraftGoal(plan.goal)
  return (
    <button
      type="button"
      onClick={onOpen}
      data-forca-roadmap-plan={plan.goal.id}
      className={cn(
        'grid w-full items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent',
        narrow ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-[minmax(0,15rem)_minmax(0,1fr)_6rem]'
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span className={cn('truncate', draft && 'text-muted-foreground')}>{plan.goal.name}</span>
        <OpenWorkPills decisions={signals.decisions} checks={0} />
      </span>
      <span className={cn('flex justify-end', narrow ? 'order-2' : 'order-3')}>
        <HorizonPill column={plan.column} draft={draft} />
      </span>
      <span className={cn('min-w-0', narrow ? 'order-3 col-span-2' : 'order-2')}>
        <PhaseChain plan={plan} phases={phases} tasks={signals.tasks} />
      </span>
    </button>
  )
}

function PhaseChain({
  plan,
  phases,
  tasks
}: {
  plan: RoadmapPlan
  phases: PhaseState[]
  tasks: number
}): React.JSX.Element {
  const t = useTranslate()
  if (phases.length === 0) {
    return (
      <span className="text-2xs text-muted-foreground italic">
        {tasks
          ? t('fleet.tasksTab.roadmap.noPhases', '{{count}} tasks, no phases', { count: tasks })
          : t('fleet.tasksTab.roadmap.notSplit', 'not split into phases yet')}
      </span>
    )
  }
  const steps = phaseSteps(
    phases,
    plan.phases.map((phase) => phaseName(phase.title))
  )
  return (
    <span className="flex min-w-0 items-center overflow-hidden">
      {steps.map((step, index) => (
        <Fragment key={step.kind === 'phase' ? step.key : `run-${step.from}`}>
          {index > 0 ? <span aria-hidden className="h-px w-3 shrink-0 bg-border" /> : null}
          <Step step={step} />
        </Fragment>
      ))}
    </span>
  )
}

const STEP =
  'inline-flex shrink-0 items-center gap-1 rounded-full border border-transparent px-1.5 text-2xs leading-[18px] whitespace-nowrap'

function Step({ step }: { step: PhaseStep }): React.JSX.Element {
  if (step.kind === 'done-run') {
    return (
      <span className={cn(STEP, 'text-muted-foreground/80')}>
        ✓ {step.from}–{step.to}
      </span>
    )
  }
  const { state, name } = step
  return (
    <span
      className={cn(
        STEP,
        state === 'done' && 'text-muted-foreground/80',
        state === 'todo' && 'text-muted-foreground',
        (state === 'doing' || state === 'review') && 'border-border bg-accent text-foreground'
      )}
    >
      {state === 'done' ? '✓ ' : state === 'doing' ? '● ' : state === 'review' ? '◐ ' : ''}
      {name}
    </span>
  )
}
