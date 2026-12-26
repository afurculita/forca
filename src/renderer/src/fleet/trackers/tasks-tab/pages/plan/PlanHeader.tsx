// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Plan page"): breadcrumb, title with its menu,
// and the meta line: horizon, approval, plan file, mockups, planning chat and progress.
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
import { useTranslate } from '@/i18n/use-translate'
import {
  isDraftGoal,
  type FleetGoal,
  type GoalHorizon
} from '../../../../../../../shared/fleet/trackers/goal-types'
import type { RoadmapColumn } from '../../../../../../../shared/fleet/trackers/roadmap-types'
import { PhaseBar, type PhaseState } from '../../ui/task-glyphs'
import { HorizonPill, Pill, useColumnLabel } from '../../ui/plan-pills'
import { HORIZON_COLUMNS } from '../../views/roadmap/roadmap-model'
import type { PlanFiles } from './use-plan-files'

const LINK =
  'rounded-sm text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground'

export function PlanHeader({
  goal,
  feature,
  column,
  pinned,
  phases,
  commits,
  chats,
  files,
  planChatTitle,
  onRoadmap,
  onOpenFeature,
  onOpenChat,
  onEdit,
  onMove
}: {
  goal: FleetGoal
  feature: FleetGoal | null
  column: RoadmapColumn
  pinned: boolean
  phases: PhaseState[]
  commits: number
  chats: number
  files: Pick<PlanFiles, 'plan' | 'mockups' | 'open'>
  /** The planning chat's title once known. */
  planChatTitle: string | null
  onRoadmap: () => void
  onOpenFeature: (featureId: string) => void
  onOpenChat: (sessionId: string) => void
  onEdit: () => void
  onMove: (horizon: GoalHorizon | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  const columnLabel = useColumnLabel()
  const done = phases.filter((phase) => phase === 'done').length
  const draft = isDraftGoal(goal)
  const progress = [
    t('fleet.tasksTab.roadmap.phaseCount', '{{done}} of {{total}}', {
      done,
      total: phases.length
    }),
    commits === 1
      ? t('fleet.tasksTab.plan.oneCommit', '1 commit')
      : t('fleet.tasksTab.plan.commits', '{{count}} commits', { count: commits }),
    chats === 1
      ? t('fleet.tasksTab.plan.oneChat', '1 chat')
      : t('fleet.tasksTab.plan.chats', '{{count}} chats', { count: chats })
  ].join(' · ')

  return (
    <header className="flex flex-col gap-1">
      <nav
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
        aria-label="Breadcrumb"
      >
        <button type="button" onClick={onRoadmap} className="hover:text-foreground">
          {t('fleet.tasksTab.view.roadmap', 'Roadmap')}
        </button>
        <span aria-hidden>›</span>
        {feature ? (
          <button
            type="button"
            onClick={() => onOpenFeature(feature.id)}
            className="min-w-0 truncate hover:text-foreground"
          >
            {feature.name}
          </button>
        ) : (
          <span>{t('fleet.tasksTab.roadmap.noFeature', 'No feature')}</span>
        )}
      </nav>
      <div className="flex min-w-0 items-center gap-1.5">
        <h1 className="min-w-0 truncate text-lg font-semibold text-foreground">{goal.name}</h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t('fleet.tasksTab.plan.menu', 'Plan actions')}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={onEdit}>
              {t('fleet.tasksTab.plan.edit', 'Edit plan')}
            </DropdownMenuItem>
            {column !== 'done' ? (
              <>
                <DropdownMenuSeparator />
                {HORIZON_COLUMNS.map((entry) => (
                  <DropdownMenuItem
                    key={entry}
                    disabled={pinned && column === entry}
                    onSelect={() => onMove(entry)}
                  >
                    {t('fleet.tasksTab.roadmap.moveTo', 'Move to {{column}}', {
                      column: columnLabel(entry)
                    })}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem disabled={!pinned} onSelect={() => onMove(null)}>
                  {t('fleet.tasksTab.roadmap.resetHorizon', 'Reset to automatic')}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
        <HorizonPill column={column} draft={false} />
        {draft ? (
          goal.sentBack ? (
            <Pill tone="warning">{t('fleet.tasksTab.plan.sentBack', 'Sent back')}</Pill>
          ) : (
            <Pill tone="draft">{t('fleet.tasksTab.plan.draft', 'Draft')}</Pill>
          )
        ) : (
          <Pill tone="success">{t('fleet.tasksTab.plan.approved', 'Approved')}</Pill>
        )}
        {files.plan ? (
          <button
            type="button"
            className={`${LINK} font-mono`}
            onClick={() => files.open(files.plan ?? '')}
          >
            {files.plan}
          </button>
        ) : null}
        {files.mockups ? (
          <button type="button" className={LINK} onClick={() => files.open(files.mockups ?? '')}>
            {t('fleet.tasksTab.plan.mockups', 'mockups')}
          </button>
        ) : null}
        {goal.planChat && planChatTitle ? (
          <span className="min-w-0 truncate">
            {t('fleet.tasksTab.plan.plannedIn', 'planned in')}{' '}
            <button
              type="button"
              className={LINK}
              onClick={() => goal.planChat && onOpenChat(goal.planChat)}
            >
              “{planChatTitle}”
            </button>
          </span>
        ) : null}
        <span className="ms-auto flex items-center gap-2">
          {phases.length ? <PhaseBar phases={phases} /> : null}
          <span className="tabular-nums">{progress}</span>
        </span>
      </div>
    </header>
  )
}
