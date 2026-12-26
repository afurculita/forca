// Forca fork (FOR-547): the project's history by day (fleet/plans/tasks-redesign.md, "Activity"):
// phases finished with their handoff, commits per task, decisions answered, checks, follow-ups,
// tasks made and tidy moves with Undo. "Show earlier" reaches back further.
import { useMemo, useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/class-names'
import { useNow } from '@/lib/window-activity/use-now'
import { useTranslate } from '@/i18n/use-translate'
import type { ActivityDay } from '../../../../../../shared/fleet/trackers/activity-types'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../shared/fleet/trackers/work-kinds'
import { activityRows, daySummary, type ActivityFilter, type DaySummary } from './activity-rows'
import { DayHeading, localDay } from './feed-parts'
import { Row, type Ctx } from './ActivityRowView'

const FILTERS: [ActivityFilter, string, string][] = [
  ['all', 'fleet.tasksTab.activity.all', 'Everything'],
  ['finished', 'fleet.tasksTab.activity.finished', 'Finished'],
  ['commits', 'fleet.tasksTab.activity.commits', 'Commits'],
  ['decisions', 'fleet.tasksTab.activity.decisions', 'Decisions'],
  ['you', 'fleet.tasksTab.activity.byYou', 'By you']
]

/** "Today: 2 phases done · 7 commits · 1 decision". */
function summaryText(t: ReturnType<typeof useTranslate>, summary: DaySummary): string {
  const { phases, commits, decisions } = summary
  return [
    t('fleet.tasksTab.activity.today', 'Today:'),
    phases === 1
      ? t('fleet.tasksTab.activity.phaseDone', '1 phase done')
      : t('fleet.tasksTab.activity.phasesDone', '{{count}} phases done', { count: phases }),
    '·',
    commits === 1
      ? t('fleet.tasksTab.activity.oneCommit', '1 commit')
      : t('fleet.tasksTab.activity.commitCount', '{{count}} commits', { count: commits }),
    '·',
    decisions === 1
      ? t('fleet.tasksTab.activity.oneDecision', '1 decision')
      : t('fleet.tasksTab.activity.decisionCount', '{{count}} decisions', { count: decisions })
  ].join(' ')
}

function isFilter(value: string): value is ActivityFilter {
  return FILTERS.some(([id]) => id === value)
}

export type ActivityLogProps = {
  /** Null while the first load runs. */
  days: readonly ActivityDay[] | null
  commitsNote: string | null
  tasks: readonly FleetTaskSummary[]
  goals: readonly FleetGoal[]
  chats: ReadonlyMap<string, ChatFacts>
  narrow: boolean
  loadingEarlier: boolean
  onEarlier: () => void
  onOpenTask: (key: string) => void
  onOpenPlan: (goalId: string) => void
  onUndoTidy: (receiptId: string) => Promise<void>
  now?: Date
}

export function ActivityLog({
  days,
  commitsNote,
  tasks,
  goals,
  chats,
  narrow,
  loadingEarlier,
  onEarlier,
  onOpenTask,
  onOpenPlan,
  onUndoTidy,
  now: fixedNow
}: ActivityLogProps): React.JSX.Element {
  const t = useTranslate()
  const clock = useNow(60_000)
  const now = useMemo(() => fixedNow ?? new Date(clock), [clock, fixedNow])
  const [filter, setFilter] = useState<ActivityFilter>('all')
  const byKey = useMemo(() => new Map(tasks.map((task) => [task.key, task])), [tasks])
  const goalsById = useMemo(() => new Map(goals.map((goal) => [goal.id, goal])), [goals])
  const shown = useMemo(() => (days ? activityRows(days, filter) : null), [days, filter])
  const today = localDay(now.toISOString())
  const summary = useMemo(() => {
    const rows = days
      ? (activityRows(days, 'all').find((day) => day.day === today)?.rows ?? [])
      : []
    return daySummary(rows, (key) => {
      const task = byKey.get(key)
      return task ? workKind(task) === 'phase' : false
    })
  }, [byKey, days, today])
  const ctx: Ctx = { t, byKey, goals: goalsById, chats, onOpenTask, onOpenPlan, onUndoTidy }

  return (
    <div className={cn('flex flex-col py-3', narrow ? 'px-3' : 'px-4')}>
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <ToggleGroup
          type="single"
          variant="chip"
          size="xs"
          spacing={1.5}
          value={filter}
          onValueChange={(next) => isFilter(next) && setFilter(next)}
          aria-label={t('fleet.tasksTab.activity.show', 'Show')}
          className="flex-wrap"
        >
          {FILTERS.map(([id, key, fallback]) => (
            <ToggleGroupItem key={id} value={id}>
              {t(key, fallback)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="flex-1" />
        <span className="text-xs text-muted-foreground" data-forca-activity-summary>
          {summaryText(t, summary)}
        </span>
      </div>
      {commitsNote ? (
        <p className="px-2 pt-1 text-xs text-muted-foreground">{commitsNote}</p>
      ) : null}
      {shown === null ? (
        <Loader2 className="m-2 size-4 animate-spin text-muted-foreground" />
      ) : shown.length === 0 ? (
        <p className="px-2 py-6 text-sm text-muted-foreground">
          {filter === 'all'
            ? t('fleet.tasksTab.activity.none', 'Nothing happened in this project in these days.')
            : t('fleet.tasksTab.activity.noneOfKind', 'Nothing of this kind in these days.')}
        </p>
      ) : (
        shown.map((day) => (
          <section key={day.day}>
            <DayHeading day={day.day} now={now} />
            <ul className="flex flex-col">
              {day.rows.map((row, index) => (
                <Row key={`${row.kind}:${row.at}:${index}`} row={row} ctx={ctx} />
              ))}
            </ul>
          </section>
        ))
      )}
      {shown !== null ? (
        <div className="px-1 pt-3">
          <Button variant="ghost" size="xs" disabled={loadingEarlier} onClick={onEarlier}>
            {loadingEarlier ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.tasksTab.activity.earlier', 'Show earlier')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
