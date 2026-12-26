// Forca fork (FOR-546): the small pills the Roadmap and the plan page share: a plan's horizon, its
// draft state and its open decisions or checks.
import type React from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { RoadmapColumn } from '../../../../../../shared/fleet/trackers/roadmap-types'

const PILL = 'h-[18px] gap-1 px-2 py-0 text-2xs font-normal leading-none'

export function Pill({
  tone = 'muted',
  className,
  children
}: {
  tone?: 'muted' | 'strong' | 'warning' | 'success' | 'draft'
  className?: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Badge
      variant={tone === 'warning' ? 'warning' : tone === 'success' ? 'success' : 'outline'}
      className={cn(
        PILL,
        tone === 'muted' && 'text-muted-foreground',
        tone === 'strong' && 'border-foreground/35 text-foreground',
        tone === 'draft' && 'border-dashed text-muted-foreground',
        className
      )}
    >
      {children}
    </Badge>
  )
}

const COLUMN_LABEL: Record<RoadmapColumn, [string, string]> = {
  now: ['fleet.tasksTab.horizon.now', 'Now'],
  next: ['fleet.tasksTab.horizon.next', 'Next'],
  later: ['fleet.tasksTab.horizon.later', 'Later'],
  done: ['fleet.tasksTab.horizon.done', 'Done']
}

export function useColumnLabel(): (column: RoadmapColumn) => string {
  const t = useTranslate()
  return (column) => t(...COLUMN_LABEL[column])
}

/** Now / Next / Later / Done; a draft shows Draft instead. */
export function HorizonPill({
  column,
  draft
}: {
  column: RoadmapColumn
  draft: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const label = useColumnLabel()
  if (draft && column !== 'done') {
    return <Pill tone="draft">{t('fleet.tasksTab.plan.draft', 'Draft')}</Pill>
  }
  return <Pill tone={column === 'now' ? 'strong' : 'muted'}>{label(column)}</Pill>
}

/** "1 decision", "2 checks": open work that needs the founder. */
export function OpenWorkPills({
  decisions,
  checks
}: {
  decisions: number
  checks: number
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!decisions && !checks) {
    return null
  }
  return (
    <>
      {decisions ? (
        <Pill tone="warning">
          {decisions === 1
            ? t('fleet.tasksTab.roadmap.oneDecision', '1 decision')
            : t('fleet.tasksTab.roadmap.decisions', '{{count}} decisions', { count: decisions })}
        </Pill>
      ) : null}
      {checks ? (
        <Pill tone="warning">
          {checks === 1
            ? t('fleet.tasksTab.roadmap.oneCheck', '1 check')
            : t('fleet.tasksTab.roadmap.checks', '{{count}} checks', { count: checks })}
        </Pill>
      ) : null}
    </>
  )
}
