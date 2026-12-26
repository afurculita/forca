// Forca fork (FOR-546): one plan on the Roadmap board: its name, phase bar and open work, with a
// menu that moves it without dragging.
import type React from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  isDraftGoal,
  type GoalHorizon
} from '../../../../../../../shared/fleet/trackers/goal-types'
import type { RoadmapPlan } from '../../../../../../../shared/fleet/trackers/roadmap-types'
import { PhaseBar, type PhaseState } from '../../ui/task-glyphs'
import { OpenWorkPills, Pill, useColumnLabel } from '../../ui/plan-pills'
import { HORIZON_COLUMNS, type PlanSignals } from './roadmap-model'

export type PlanCardProps = {
  plan: RoadmapPlan
  phases: PhaseState[]
  signals: PlanSignals
  onOpen: () => void
  /** Null goes back to the column its tasks give it. */
  onMove: (horizon: GoalHorizon | null) => void
}

export function PlanCardBody({
  plan,
  phases,
  signals
}: Pick<PlanCardProps, 'plan' | 'phases' | 'signals'>): React.JSX.Element {
  const t = useTranslate()
  const done = phases.filter((phase) => phase === 'done').length
  return (
    <>
      <div className="mb-1 pe-5 text-xs leading-snug font-medium text-foreground">
        {plan.goal.name}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-2xs text-muted-foreground">
        {phases.length ? (
          <>
            <PhaseBar phases={phases} />
            <span className="tabular-nums">
              {t('fleet.tasksTab.roadmap.phaseCount', '{{done}} of {{total}}', {
                done,
                total: phases.length
              })}
            </span>
          </>
        ) : signals.tasks ? (
          <span>
            {t('fleet.tasksTab.roadmap.noPhases', '{{count}} tasks, no phases', {
              count: signals.tasks
            })}
          </span>
        ) : null}
        {isDraftGoal(plan.goal) ? (
          <Pill tone="draft">{t('fleet.tasksTab.plan.draft', 'Draft')}</Pill>
        ) : null}
        <OpenWorkPills decisions={signals.decisions} checks={signals.checks} />
      </div>
    </>
  )
}

export function PlanCardMenu({
  plan,
  onOpen,
  onMove
}: Pick<PlanCardProps, 'plan' | 'onOpen' | 'onMove'>): React.JSX.Element {
  const t = useTranslate()
  const columnLabel = useColumnLabel()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute end-1 top-1 can-hover:opacity-0 can-hover:group-hover/card:opacity-100 can-hover:group-focus-within/card:opacity-100 data-[state=open]:opacity-100"
          aria-label={t('fleet.tasksTab.roadmap.planMenu', 'Plan actions')}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        <DropdownMenuItem onSelect={onOpen}>
          {t('fleet.tasksTab.roadmap.openPlan', 'Open plan')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {HORIZON_COLUMNS.map((column) => (
          <DropdownMenuItem
            key={column}
            disabled={plan.pinned && plan.column === column}
            onSelect={() => onMove(column)}
          >
            {t('fleet.tasksTab.roadmap.moveTo', 'Move to {{column}}', {
              column: columnLabel(column)
            })}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem disabled={!plan.pinned} onSelect={() => onMove(null)}>
          {t('fleet.tasksTab.roadmap.resetHorizon', 'Reset to automatic')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function planCardClass(plan: RoadmapPlan, dragging = false): string {
  return cn(
    'group/card relative mb-1.5 block w-full cursor-pointer rounded-md border border-border bg-card px-2 py-1.5 text-start outline-none last:mb-0 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
    isDraftGoal(plan.goal) && 'border-dashed',
    dragging && 'opacity-40'
  )
}
