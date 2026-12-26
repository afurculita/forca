// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Plan page"): what the plan produced besides
// phases: its decisions (open first), checks, follow-ups and the plan log.
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask, workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { errorText, type FleetTrackersClient } from '../../../fleet-trackers-client'
import { forgetFleetGoals } from '../../../task-page/use-fleet-goals'
import { notifyFleetTasksChanged } from '../../../work/fleet-task-change-events'
import { formatWhen, KindIcon } from '../../ui/task-glyphs'

const RAIL_HEAD =
  'mb-1 flex items-center text-2xs font-semibold tracking-wider text-muted-foreground uppercase'

function RailSection({
  title,
  count,
  children
}: {
  title: string
  count: number
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section aria-label={title}>
      <h3 className={RAIL_HEAD}>
        {title}
        <span className="ms-auto font-medium text-muted-foreground/70 tabular-nums">{count}</span>
      </h3>
      {children}
    </section>
  )
}

function MiniRow({
  task,
  label,
  right,
  warn = false,
  onOpen
}: {
  task: FleetTaskSummary
  label: string
  right: string
  warn?: boolean
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onOpen(task)}
      className="flex w-full min-w-0 items-center gap-1.5 rounded-sm px-1.5 py-1 text-start text-xs hover:bg-accent"
    >
      <KindIcon kind={workKind(task)} open={isOpenTask(task)} />
      <span className="min-w-0 truncate text-foreground">{label}</span>
      <span
        className={cn(
          'ms-auto shrink-0 text-2xs',
          warn ? 'text-status-warning-text' : 'text-muted-foreground'
        )}
      >
        {right}
      </span>
    </button>
  )
}

export function PlanRail({
  client,
  goal,
  tasks,
  now,
  onOpenTask
}: {
  client: FleetTrackersClient
  goal: FleetGoal
  tasks: readonly FleetTaskSummary[]
  now?: Date
  onOpenTask: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const t = useTranslate()
  const ofKind = (kind: string) => tasks.filter((task) => workKind(task) === kind)
  const decisions = ofKind('decision').sort(
    (a, b) =>
      Number(!isOpenTask(a)) - Number(!isOpenTask(b)) ||
      (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
  )
  const checks = ofKind('verify').sort((a, b) => Number(!isOpenTask(a)) - Number(!isOpenTask(b)))
  const followUps = ofKind('follow-up').sort(
    (a, b) => Number(!isOpenTask(a)) - Number(!isOpenTask(b))
  )
  return (
    <div className="flex flex-col gap-3.5">
      <RailSection title={t('fleet.tasksTab.plan.decisions', 'Decisions')} count={decisions.length}>
        {decisions.length === 0 ? (
          <p className="px-1.5 text-xs text-muted-foreground">
            {t('fleet.tasksTab.plan.noDecisions', 'No questions asked.')}
          </p>
        ) : null}
        {decisions.map((task) => {
          const answer = task.decision?.answer
          const open = isOpenTask(task)
          return (
            <MiniRow
              key={task.ref.id}
              task={task}
              label={answer ? `${task.title} → ${answer.text}` : task.title}
              right={
                open
                  ? t('fleet.tasksTab.plan.open', 'open')
                  : formatWhen(answer?.at ?? task.doneAt ?? task.updatedAt, now)
              }
              warn={open}
              onOpen={onOpenTask}
            />
          )
        })}
      </RailSection>
      {checks.length ? (
        <RailSection title={t('fleet.tasksTab.plan.checks', 'Checks')} count={checks.length}>
          {checks.map((task) => {
            const result = task.check?.result?.outcome
            return (
              <MiniRow
                key={task.ref.id}
                task={task}
                label={task.title}
                right={
                  result === 'passed'
                    ? t('fleet.tasksTab.plan.passed', 'passed')
                    : result === 'failed'
                      ? t('fleet.tasksTab.plan.failed', 'failed')
                      : isOpenTask(task)
                        ? t('fleet.tasksTab.plan.toDo', 'to do')
                        : (task.status?.label ?? '')
                }
                warn={result === 'failed'}
                onOpen={onOpenTask}
              />
            )
          })}
        </RailSection>
      ) : null}
      {followUps.length ? (
        <RailSection
          title={t('fleet.tasksTab.plan.followUpsTitle', 'Follow-ups')}
          count={followUps.length}
        >
          {followUps.map((task) => (
            <MiniRow
              key={task.ref.id}
              task={task}
              label={task.title}
              right={task.key}
              onOpen={onOpenTask}
            />
          ))}
        </RailSection>
      ) : null}
      <PlanLog client={client} goal={goal} now={now} />
    </div>
  )
}

function PlanLog({
  client,
  goal,
  now
}: {
  client: FleetTrackersClient
  goal: FleetGoal
  now?: Date
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const entries = goal.log.toReversed()

  const add = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await client.addGoalLog(goal.id, draft)
      forgetFleetGoals()
      notifyFleetTasksChanged()
      setDraft('')
    } catch (caught) {
      setError(errorText(caught))
    }
    setBusy(false)
  }

  return (
    <RailSection title={t('fleet.tasksTab.plan.log', 'Plan log')} count={goal.log.length}>
      <ul className="flex flex-col">
        {entries.map((entry) => (
          <li
            key={entry.id}
            data-goal-log-entry=""
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-1.5 px-1.5 py-1 text-xs"
          >
            <span className="text-muted-foreground" title={entry.author}>
              {formatWhen(entry.createdAt, now)}
            </span>
            <span className="whitespace-pre-wrap text-foreground">{entry.body}</span>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-col gap-1.5 px-1.5">
        <Textarea
          value={draft}
          rows={2}
          disabled={busy}
          placeholder={t('fleet.tasksTab.plan.addNote', 'Add a note')}
          aria-label={t('fleet.tasksTab.plan.newNote', 'New log note')}
          className="min-h-0 text-xs"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && draft.trim()) {
              event.preventDefault()
              void add()
            }
          }}
        />
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        {draft.trim() ? (
          <Button
            size="xs"
            variant="outline"
            className="self-end"
            disabled={busy}
            onClick={() => void add()}
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.tasksTab.plan.addNoteButton', 'Add note')}
          </Button>
        ) : null}
      </div>
    </RailSection>
  )
}
