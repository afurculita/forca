// Forca fork (FOR-547): one row of the Activity feed: its time, its mark and what happened.
import { useState } from 'react'
import type React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import type { useTranslate } from '@/i18n/use-translate'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../shared/fleet/trackers/work-kinds'
import { receiptText } from '../../tidy/fleet-tidy-run'
import { actorName } from '../ui/task-glyphs'
import type { ActivityRow } from './activity-rows'
import { HandoffQuote, timeOf } from './feed-parts'
import { questionOf } from './DecisionEntries'

const STATUS_LABELS: Record<string, [string, string]> = {
  backlog: ['fleet.tasksTab.status.backlog', 'Backlog'],
  todo: ['fleet.tasksTab.status.todo', 'To do'],
  doing: ['fleet.tasksTab.status.doing', 'In progress'],
  review: ['fleet.tasksTab.status.review', 'In review'],
  done: ['fleet.tasksTab.status.done', 'Done'],
  wontdo: ['fleet.tasksTab.status.wontdo', "Won't do"]
}

export type Ctx = {
  t: ReturnType<typeof useTranslate>
  byKey: ReadonlyMap<string, FleetTaskSummary>
  goals: ReadonlyMap<string, FleetGoal>
  chats: ReadonlyMap<string, ChatFacts>
  onOpenTask: (key: string) => void
  onOpenPlan: (goalId: string) => void
  onUndoTidy: (receiptId: string) => Promise<void>
}

const ICONS: Record<ActivityRow['kind'], string> = {
  finished: '✓',
  commits: '⎇',
  answered: '◆',
  asked: '◆',
  check: '✓',
  'follow-up': '↳',
  created: '+',
  started: '▸',
  status: '→',
  tidy: '↺',
  note: '✎'
}

function iconClass(row: ActivityRow): string {
  if (row.kind === 'finished' || (row.kind === 'check' && row.passed)) {
    return 'text-status-success'
  }
  if (row.kind === 'check') {
    return 'text-destructive'
  }
  if (row.kind === 'answered' || row.kind === 'asked') {
    return 'text-status-warning'
  }
  return 'text-muted-foreground'
}

export function Row({ row, ctx }: { row: ActivityRow; ctx: Ctx }): React.JSX.Element {
  return (
    <li
      data-forca-activity-row={row.kind}
      className="grid grid-cols-[3.75rem_1rem_1fr] items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
    >
      <span className="pt-0.5 text-2xs whitespace-nowrap tabular-nums text-muted-foreground">
        {timeOf(row.at)}
      </span>
      <span aria-hidden className={cn('pt-0.5 text-center text-2xs', iconClass(row))}>
        {ICONS[row.kind]}
      </span>
      <div className="min-w-0 text-foreground/90">
        <RowText row={row} ctx={ctx} />
      </div>
    </li>
  )
}

function TaskLink({
  taskKey,
  children,
  ctx
}: {
  taskKey: string
  children: React.ReactNode
  ctx: Ctx
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => ctx.onOpenTask(taskKey)}
      className="text-left font-medium text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
    >
      {children}
    </button>
  )
}

function Dim({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <span className="ms-1.5 text-xs text-muted-foreground">{children}</span>
}

/** "Claude in "Chat"", "you", or nothing when nobody is known. */
function byWhom(ctx: Ctx, actor: TaskActor | null): string | null {
  if (!actor) {
    return null
  }
  if (actor.type === 'person') {
    return ctx.t('fleet.tasksTab.activity.byYouMeta', 'by you')
  }
  const name = actorName(actor)
  const title =
    actor.type === 'agent' && actor.sessionId ? ctx.chats.get(actor.sessionId)?.title : null
  return title
    ? ctx.t('fleet.tasksTab.activity.agentIn', '{{agent}} in "{{chat}}"', {
        agent: name,
        chat: title
      })
    : name
}

function meta(...parts: (string | null | undefined)[]): string | null {
  return parts.filter(Boolean).join(' · ') || null
}

function RowText({ row, ctx }: { row: ActivityRow; ctx: Ctx }): React.JSX.Element {
  const { t } = ctx
  switch (row.kind) {
    case 'finished': {
      const task = ctx.byKey.get(row.task.key)
      const phase = task ? workKind(task) === 'phase' : false
      const info = meta(row.task.key, byWhom(ctx, row.actor))
      return (
        <>
          {phase
            ? t('fleet.tasksTab.activity.phaseFinished', 'Phase finished:')
            : t('fleet.tasksTab.activity.taskFinished', 'Finished:')}{' '}
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {row.task.title}
          </TaskLink>
          {info ? <Dim>{info}</Dim> : null}
          {row.handoff ? <HandoffQuote note={row.handoff} /> : null}
        </>
      )
    }
    case 'commits': {
      const count = row.commits.length
      return (
        <>
          {row.branch
            ? t('fleet.tasksTab.activity.commitsTo', '{{count}} commits to {{branch}}', {
                count,
                branch: row.branch
              })
            : t('fleet.tasksTab.activity.commitsCount', '{{count}} commits', { count })}
          {row.taskKey ? (
            <Dim>
              <button
                type="button"
                onClick={() => row.taskKey && ctx.onOpenTask(row.taskKey)}
                className="hover:text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
              >
                {row.taskKey}
              </button>
            </Dim>
          ) : null}
          <ul className="mt-1 flex flex-col gap-0.5">
            {row.commits.map((commit) => (
              <li
                key={commit.hash}
                className="flex min-w-0 items-baseline gap-2 text-xs text-foreground/85"
              >
                <span className="shrink-0 font-mono text-2xs text-muted-foreground">
                  {commit.shortHash}
                </span>
                <span className="min-w-0 truncate">{commit.subject}</span>
                {commit.added || commit.removed ? (
                  <span className="shrink-0 font-mono text-2xs tabular-nums">
                    <span className="text-status-success">+{commit.added}</span>{' '}
                    <span className="text-destructive">−{commit.removed}</span>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )
    }
    case 'answered': {
      const answer = row.answer.replace(/^\s*\([0-9a-z]\)\s*/i, '')
      return (
        <>
          {row.actor && row.actor.type !== 'person'
            ? t('fleet.tasksTab.activity.agentAnswered', '{{agent}} answered', {
                agent: actorName(row.actor)
              })
            : t('fleet.tasksTab.activity.youAnswered', 'You answered')}{' '}
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {questionOf(row.task)}
          </TaskLink>
          {answer ? (
            <>
              {' '}
              <span aria-hidden className="text-status-success">
                →
              </span>{' '}
              {answer}
            </>
          ) : null}
          <Dim>{row.task.key}</Dim>
        </>
      )
    }
    case 'asked': {
      const info = meta(row.task.key, byWhom(ctx, row.actor))
      return (
        <>
          {t('fleet.tasksTab.activity.asked', 'Asked:')}{' '}
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {questionOf(row.task)}
          </TaskLink>
          {info ? <Dim>{info}</Dim> : null}
        </>
      )
    }
    case 'check': {
      const info = meta(row.task.key, byWhom(ctx, row.actor))
      return (
        <>
          {row.passed
            ? t('fleet.tasksTab.activity.checkPassed', 'Check passed:')
            : t('fleet.tasksTab.activity.checkFailed', 'Check failed:')}{' '}
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {row.task.title}
          </TaskLink>
          {info ? <Dim>{info}</Dim> : null}
          {row.note ? <p className="mt-0.5 text-xs text-muted-foreground">{row.note}</p> : null}
        </>
      )
    }
    case 'follow-up': {
      const child = ctx.byKey.get(row.child)
      const info = meta(
        row.child,
        t('fleet.tasksTab.activity.fromTask', 'from {{key}}', { key: row.task.key }),
        byWhom(ctx, row.actor)
      )
      return (
        <>
          {t('fleet.tasksTab.activity.followUp', 'Follow-up made:')}{' '}
          <TaskLink taskKey={row.child} ctx={ctx}>
            {child?.title ?? row.title ?? row.child}
          </TaskLink>
          {info ? <Dim>{info}</Dim> : null}
        </>
      )
    }
    case 'created': {
      const first = row.tasks[0]
      if (!first) {
        return <span />
      }
      if (row.tasks.length === 1) {
        const info = meta(first.key, byWhom(ctx, row.actor))
        return (
          <>
            {t('fleet.tasksTab.activity.created', 'Created:')}{' '}
            <TaskLink taskKey={first.key} ctx={ctx}>
              {first.title}
            </TaskLink>
            {info ? <Dim>{info}</Dim> : null}
          </>
        )
      }
      const goalIds = new Set(row.tasks.map((task) => ctx.byKey.get(task.key)?.planning?.goalId))
      const [goalId] = goalIds
      const goal = goalIds.size === 1 && goalId ? ctx.goals.get(goalId) : undefined
      const info = byWhom(ctx, row.actor)
      return (
        <>
          {goal ? (
            <>
              {t('fleet.tasksTab.activity.createdFor', '{{count}} tasks created for', {
                count: row.tasks.length
              })}{' '}
              <button
                type="button"
                onClick={() => ctx.onOpenPlan(goal.id)}
                className="text-left font-medium text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
              >
                {goal.name}
              </button>
            </>
          ) : (
            t('fleet.tasksTab.activity.createdMany', '{{count}} tasks created', {
              count: row.tasks.length
            })
          )}
          <Dim>{meta(row.tasks.map((task) => task.key).join(', '), info)}</Dim>
        </>
      )
    }
    case 'started': {
      const info = meta(row.task.key, byWhom(ctx, row.actor))
      return (
        <>
          {t('fleet.tasksTab.activity.started', 'Started:')}{' '}
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {row.task.title}
          </TaskLink>
          {info ? <Dim>{info}</Dim> : null}
        </>
      )
    }
    case 'status': {
      const [key, fallback] = STATUS_LABELS[row.to] ?? ['', row.to]
      const info = byWhom(ctx, row.actor)
      return (
        <>
          <TaskLink taskKey={row.task.key} ctx={ctx}>
            {row.task.key}
          </TaskLink>{' '}
          {t('fleet.tasksTab.activity.movedTo', 'moved to {{status}}', {
            status: key ? t(key, fallback) : fallback
          })}
          {info ? <Dim>{info}</Dim> : null}
        </>
      )
    }
    case 'tidy':
      return <TidyText receipt={row.receipt} ctx={ctx} />
    case 'note': {
      const line = row.body.split('\n').find((text) => text.trim()) ?? ''
      return (
        <>
          {t('fleet.tasksTab.activity.planNote', 'Plan note on')}{' '}
          <button
            type="button"
            onClick={() => ctx.onOpenPlan(row.goalId)}
            className="text-left font-medium text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {row.goalName}
          </button>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{line}</p>
        </>
      )
    }
  }
}

function TidyText({
  receipt,
  ctx
}: {
  receipt: Extract<ActivityRow, { kind: 'tidy' }>['receipt']
  ctx: Ctx
}): React.JSX.Element {
  const { t } = ctx
  const [busy, setBusy] = useState(false)
  const { title, description } = receiptText(receipt)
  return (
    <>
      {receipt.kind === 'task-reset' ? (
        <>
          {t('fleet.tasksTab.activity.tidyMoved', 'Tidy moved')}{' '}
          <TaskLink taskKey={receipt.task.key} ctx={ctx}>
            {receipt.task.key}
          </TaskLink>{' '}
          {t('fleet.tasksTab.activity.tidyBack', 'back to To do')}
          <Dim>{t('fleet.tasksTab.activity.tidyWhy', 'no open chat for a day')}</Dim>
        </>
      ) : (
        <>
          {title}
          <Dim>{description}</Dim>
        </>
      )}
      {receipt.undone ? (
        <Dim>{t('fleet.tasksTab.activity.undone', 'undone')}</Dim>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          disabled={busy}
          className="ms-1.5 h-5 px-1.5 align-baseline"
          onClick={() => {
            setBusy(true)
            void ctx.onUndoTidy(receipt.id).finally(() => setBusy(false))
          }}
        >
          {t('fleet.tidy.undo', 'Undo')}
        </Button>
      )}
    </>
  )
}
