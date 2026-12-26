// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Plan page"): the phases top to bottom. A done
// phase shows its stats and handoff, the running one its live chat, the next one Start.
import type React from 'react'
import { GitCommitHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import { ActorBadge, formatSpan, formatWhen, StatusIcon } from '../../ui/task-glyphs'
import {
  chatTime,
  elapsedSince,
  liveChat,
  type Handoff,
  type PhaseRow,
  type PlanFacts
} from './plan-model'

export function PhaseStepper({
  rows,
  facts,
  now,
  onOpenTask,
  onStart,
  onOpenChat
}: {
  rows: PhaseRow[]
  facts: PlanFacts
  now?: Date
  onOpenTask: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
  onOpenChat: (sessionId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('fleet.tasksTab.plan.noPhases', 'This plan has no phases yet.')}
      </p>
    )
  }
  return (
    <ol className="flex flex-col" aria-label={t('fleet.tasksTab.plan.phases', 'Phases')}>
      {rows.map((row, index) => (
        <li key={row.task.ref.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2.5">
          <div className="flex flex-col items-center pt-[3px]">
            <StatusIcon status={row.task.status} />
            {index < rows.length - 1 ? <span className="my-1 w-px flex-1 bg-border" /> : null}
          </div>
          <div className={cn('min-w-0', index < rows.length - 1 && 'pb-3.5')}>
            <PhaseTitle row={row} now={now} onOpenTask={onOpenTask} onStart={onStart} />
            {row.state === 'done' ? <DoneDetails row={row} facts={facts} /> : null}
            {row.state === 'running' ? (
              <RunningChat row={row} facts={facts} now={now} onOpenChat={onOpenChat} />
            ) : null}
            {row.state === 'waiting' && row.waitsOn ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {/^\d+$/.test(row.waitsOn)
                  ? t('fleet.tasksTab.plan.waitsOnPhase', 'waits on phase {{number}}', {
                      number: row.waitsOn
                    })
                  : t('fleet.tasksTab.plan.waitsOn', 'waits on {{key}}', { key: row.waitsOn })}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

function PhaseTitle({
  row,
  now,
  onOpenTask,
  onStart
}: {
  row: PhaseRow
  now?: Date
  onOpenTask: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const t = useTranslate()
  const quiet = row.state === 'later'
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <button
        type="button"
        onClick={() => onOpenTask(row.task)}
        className={cn(
          'min-w-0 truncate rounded-sm text-start font-medium hover:underline',
          quiet ? 'text-muted-foreground' : 'text-foreground'
        )}
      >
        {row.number} · {row.name}
      </button>
      <span className="ms-auto flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <span className="tabular-nums">{row.task.key}</span>
        {row.state === 'done' && row.task.doneAt ? (
          <span>{formatWhen(row.task.doneAt, now)}</span>
        ) : null}
        {row.state === 'running' ? <span>{t('fleet.tasksTab.plan.now', 'now')}</span> : null}
        {row.state === 'next' || row.state === 'waiting' ? (
          <Button
            size="xs"
            variant={row.state === 'next' ? 'default' : 'outline'}
            disabled={row.state !== 'next'}
            onClick={() => onStart(row.task)}
          >
            {t('fleet.tasksTab.plan.start', 'Start')}
          </Button>
        ) : null}
      </span>
    </div>
  )
}

function DoneDetails({ row, facts }: { row: PhaseRow; facts: PlanFacts }): React.JSX.Element {
  const t = useTranslate()
  const time = chatTime(row.chats, facts)
  const commits = facts.commits.get(row.task.ref.id)?.commits.length
  const stats = [
    row.chats.length
      ? [
          row.chats.length === 1
            ? t('fleet.tasksTab.plan.oneChat', '1 chat')
            : t('fleet.tasksTab.plan.chats', '{{count}} chats', { count: row.chats.length }),
          time ? formatSpan(time) : null
        ]
          .filter(Boolean)
          .join(' · ')
      : null,
    row.decisions
      ? row.decisions === 1
        ? t('fleet.tasksTab.roadmap.oneDecision', '1 decision')
        : t('fleet.tasksTab.roadmap.decisions', '{{count}} decisions', { count: row.decisions })
      : null,
    row.followUps
      ? row.followUps === 1
        ? t('fleet.tasksTab.plan.oneFollowUp', '1 follow-up')
        : t('fleet.tasksTab.plan.followUps', '{{count}} follow-ups', { count: row.followUps })
      : null
  ]
  return (
    <>
      <div className="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
        {stats[0] ? <span>{stats[0]}</span> : null}
        {commits ? (
          <span className="inline-flex items-center gap-1">
            <GitCommitHorizontal className="size-3" />
            {commits === 1
              ? t('fleet.tasksTab.plan.oneCommit', '1 commit')
              : t('fleet.tasksTab.plan.commits', '{{count}} commits', { count: commits })}
          </span>
        ) : null}
        {stats.slice(1).map((stat) => (stat ? <span key={stat}>{stat}</span> : null))}
      </div>
      {row.handoff ? <HandoffNote handoff={row.handoff} /> : null}
    </>
  )
}

function HandoffNote({ handoff }: { handoff: Handoff }): React.JSX.Element {
  const t = useTranslate()
  const lines: [string, string | null, boolean][] = [
    [t('fleet.tasksTab.plan.shipped', 'Shipped'), handoff.shipped, false],
    [t('fleet.tasksTab.plan.left', 'Left'), handoff.left, false],
    [t('fleet.tasksTab.plan.watch', 'Watch'), handoff.watch, true]
  ]
  return (
    <div className="mt-1.5 grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 rounded-md border border-border bg-card px-2.5 py-2 text-xs text-foreground/90">
      {handoff.intro ? <p className="col-span-2 whitespace-pre-wrap">{handoff.intro}</p> : null}
      {lines.map(([label, body, warn]) =>
        body ? (
          <div key={label} className="contents">
            <span className={warn ? 'text-status-warning-text' : 'text-muted-foreground'}>
              {label}
            </span>
            <span className="whitespace-pre-wrap">{body}</span>
          </div>
        ) : null
      )}
    </div>
  )
}

function RunningChat({
  row,
  facts,
  now,
  onOpenChat
}: {
  row: PhaseRow
  facts: PlanFacts
  now?: Date
  onOpenChat: (sessionId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const chat = liveChat(row.chats, facts)
  if (!chat) {
    return (
      <p className="mt-0.5 text-xs text-muted-foreground">
        {row.chats.length
          ? t('fleet.tasksTab.plan.chatElsewhere', 'Its chat is not on this host.')
          : t('fleet.tasksTab.plan.noChat', 'No chat works on it yet.')}
      </p>
    )
  }
  const span = chat.activeMs ?? elapsedSince(chat.startedAt, now)
  const running = chat.state === 'working' || chat.state === 'waiting'
  const line = chat.state === 'waiting' && chat.waitingFor ? chat.waitingFor : chat.recapLine
  return (
    <button
      type="button"
      onClick={() => onOpenChat(chat.sessionId)}
      className="mt-1.5 flex w-full flex-col gap-0.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-start text-xs hover:bg-accent"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          aria-hidden
          className={cn(
            'size-1.5 shrink-0 rounded-full',
            running ? 'bg-status-success motion-safe:animate-pulse' : 'bg-muted-foreground/50'
          )}
        />
        <ActorBadge
          actor={
            chat.agent ? { type: 'agent', agent: chat.agent, sessionId: chat.sessionId } : null
          }
        />
        <span className="min-w-0 truncate text-foreground">
          {chat.title ?? t('fleet.tasksTab.plan.untitledChat', 'Untitled chat')}
        </span>
        {chat.state === 'waiting' ? (
          <span className="shrink-0 text-status-warning-text">
            {t('fleet.tasksTab.plan.waiting', 'waiting')}
          </span>
        ) : null}
        <span className="ms-auto shrink-0 text-2xs text-muted-foreground">{formatSpan(span)}</span>
      </span>
      {line ? <span className="truncate text-muted-foreground">▸ {line}</span> : null}
    </button>
  )
}
