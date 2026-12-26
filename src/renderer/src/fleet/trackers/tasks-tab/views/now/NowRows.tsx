// Forca fork: the Now view's Working now cards and its In review and Up next rows
// (fleet/plans/tasks-redesign.md, "Now").
import { lazy, Suspense, useState } from 'react'
import type React from 'react'
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { ActorBadge, StatusIcon, formatSpan, formatWhen } from '../../ui/task-glyphs'
import { taskTitle } from '../task-title'
import type { PhasePlace, ReviewRow, UpNextRow, WorkingCard } from './now-model'
import { Commits, KEY, META, Pill, ROW, type NowActions } from './now-parts'

const TaskLivePeek = lazy(() =>
  import('../../live/TaskLivePeek').then((module) => ({ default: module.TaskLivePeek }))
)

function phaseText(
  t: ReturnType<typeof useTranslate>,
  planName: string | null,
  phase: PhasePlace | null
): string {
  const place = phase ? t('fleet.now.phaseOf', 'phase {{number}} of {{of}}', phase) : null
  if (planName) {
    return place ? `${planName} · ${place}` : planName
  }
  return place ?? t('fleet.now.noPlan', 'no plan')
}

function commitsText(t: ReturnType<typeof useTranslate>, count: number): string {
  return count === 1
    ? t('fleet.now.oneCommit', '1 commit')
    : t('fleet.now.commits', '{{count}} commits', { count })
}

export function WorkingCardView({
  card,
  actions,
  now,
  worktreeId
}: {
  card: WorkingCard
  actions: NowActions
  now: number
  /** The workspace whose Tasks tab shows the card; null hides the live peek. */
  worktreeId: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const [peek, setPeek] = useState(false)
  const { task, chat } = card
  const waiting = chat.state === 'waiting'
  const started = Date.parse(chat.startedAt ?? '')
  const span = chat.activeMs ?? (Number.isFinite(started) ? now - started : null)
  const line = waiting
    ? t('fleet.now.waitingFor', 'Waiting: {{reason}}', {
        reason: chat.waitingFor ?? t('fleet.now.waitingOnYou', 'waits on you')
      })
    : chat.recapLine
  return (
    <div
      data-forca-now-working={task.key}
      className="flex min-w-0 flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-[13px]"
    >
      <div className="flex min-w-0 items-center gap-2">
        {worktreeId ? (
          <Button
            size="icon-xs"
            variant="ghost"
            className="-ms-1"
            aria-expanded={peek}
            aria-label={
              peek
                ? t('fleet.now.hidePeek', 'Hide live chat')
                : t('fleet.now.showPeek', 'Show live chat')
            }
            onClick={() => setPeek(!peek)}
          >
            {peek ? <ChevronDown /> : <ChevronRight />}
          </Button>
        ) : null}
        <span
          aria-hidden
          className={cn(
            'size-[7px] shrink-0 rounded-full',
            waiting ? 'bg-status-warning' : 'bg-status-success motion-safe:animate-pulse'
          )}
        />
        <ActorBadge actor={chat.agent ? { type: 'agent', agent: chat.agent } : null} />
        <button
          type="button"
          className="min-w-0 truncate text-left font-medium hover:underline"
          onClick={() => actions.openTask(task)}
        >
          {chat.title ?? taskTitle(task.title)}
        </button>
        <span className="ms-auto shrink-0 font-mono text-2xs text-muted-foreground">
          {task.key}
        </span>
      </div>
      <div className={META}>{phaseText(t, card.planName, card.phase)}</div>
      {line ? (
        <div
          className={cn(
            'truncate text-xs',
            waiting ? 'text-status-warning-text' : 'text-foreground/85'
          )}
        >
          ▸ {line}
        </div>
      ) : null}
      <div className="mt-0.5 flex items-center gap-2.5 text-xs text-muted-foreground">
        {span !== null ? <span>{formatSpan(span)}</span> : null}
        <span>{commitsText(t, card.commits)}</span>
        <Button
          size="xs"
          variant="outline"
          className="ms-auto"
          onClick={() => actions.openChat(chat.sessionId)}
        >
          {t('fleet.now.openChat', 'Open chat')}
        </Button>
      </div>
      {peek && worktreeId ? (
        <Suspense fallback={<Loader2 className="size-4 animate-spin text-muted-foreground" />}>
          <TaskLivePeek sessionId={chat.sessionId} worktreeId={worktreeId} compact />
        </Suspense>
      ) : null}
    </div>
  )
}

export function ReviewRowView({ row, actions }: { row: ReviewRow; actions: NowActions }) {
  const t = useTranslate()
  return (
    <button
      type="button"
      className={cn(ROW, 'w-full text-left')}
      onClick={() => actions.openTask(row.task)}
    >
      <StatusIcon status={row.task.status} />
      <span className={KEY}>{row.task.key}</span>
      <span className="min-w-0 truncate">{taskTitle(row.task.title)}</span>
      {row.planName ? <span className={META}>{row.planName}</span> : null}
      <span className="ms-auto flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
        <Commits count={row.commits} />
        {row.pr !== null ? (
          <Pill>{t('fleet.now.pr', 'PR #{{number}}', { number: row.pr })}</Pill>
        ) : null}
        {row.openChecks ? (
          <Pill warn>
            {row.openChecks === 1
              ? t('fleet.now.oneCheck', '1 check')
              : t('fleet.now.checks', '{{count}} checks', { count: row.openChecks })}
          </Pill>
        ) : null}
        <span>{formatWhen(row.task.updatedAt)}</span>
      </span>
    </button>
  )
}

export function UpNextRowView({ row, actions }: { row: UpNextRow; actions: NowActions }) {
  const t = useTranslate()
  const meta = row.ready
    ? t('fleet.now.ready', 'ready')
    : row.waitsOn
      ? t('fleet.now.waitsOn', 'waits on {{key}}', { key: row.waitsOn })
      : (row.blockedReason ?? t('fleet.now.blocked', 'blocked'))
  return (
    <div className={ROW}>
      <StatusIcon status={row.task.status} />
      <span className={KEY}>{row.task.key}</span>
      <button
        type="button"
        className="min-w-0 truncate text-left hover:underline"
        onClick={() => actions.openTask(row.task)}
      >
        {taskTitle(row.task.title)}
      </button>
      <span className={META}>
        {row.goal.name} · {t('fleet.now.phaseOf', 'phase {{number}} of {{of}}', row.phase)} · {meta}
      </span>
      <span className="ms-auto shrink-0">
        <Button
          size="xs"
          variant="outline"
          disabled={!row.ready}
          title={row.ready ? undefined : meta}
          onClick={() => actions.start(row.task)}
        >
          {t('fleet.now.start', 'Start')}
        </Button>
      </span>
    </div>
  )
}
