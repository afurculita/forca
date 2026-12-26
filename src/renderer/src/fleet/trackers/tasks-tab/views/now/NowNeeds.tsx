// Forca fork: the Now view's Needs you: decisions with their options, checks with their result
// buttons, and plans waiting for approval (fleet/plans/tasks-redesign.md, "Now").
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import { needsYouKey } from '../../../../../../../shared/fleet/trackers/needs-you'
import type { CheckOutcome } from '../../../../../../../shared/fleet/trackers/task-history'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import { ActorBadge, KindIcon, actorName, formatWhen } from '../../ui/task-glyphs'
import { taskTitle } from '../task-title'
import { topDecision, type NowNeed } from './now-model'
import { Dot, NeedMeta, SectionHead, useBusy, type NowActions } from './now-parts'

function AskedBy({ need }: { need: NowNeed }): React.JSX.Element | null {
  const t = useTranslate()
  if (!need.by || need.by.type !== 'agent') {
    return null
  }
  const name = actorName(need.by)
  return (
    <>
      <Dot />
      <ActorBadge actor={need.by} className="size-3.5" />
      <span className="truncate">
        {need.chatTitle
          ? t('fleet.now.byIn', '{{name}} in "{{chat}}"', { name, chat: need.chatTitle })
          : name}
      </span>
    </>
  )
}

function DecisionNeed({
  need,
  task,
  top,
  actions
}: {
  need: NowNeed
  task: FleetTaskSummary
  top: boolean
  actions: NowActions
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, run] = useBusy()
  const options = task.decision?.options ?? []
  const recommended = task.decision?.recommended
  return (
    <>
      <div className="font-medium">{taskTitle(task.title)}</div>
      <NeedMeta>
        <span className="font-mono text-2xs">{task.key}</span>
        {need.planName ? (
          <>
            <Dot />
            <span className="truncate">{need.planName}</span>
          </>
        ) : null}
        <AskedBy need={need} />
        <Dot />
        <span>{formatWhen(task.createdAt)}</span>
      </NeedMeta>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {options.map((option, index) => (
          <Button
            key={index}
            size="xs"
            variant="outline"
            disabled={busy}
            onClick={() => run(() => actions.answer(task, index))}
            className={cn(
              'h-auto min-h-6 py-0.5 text-left whitespace-normal',
              index === recommended && 'border-status-warning-border'
            )}
          >
            {top && index < 9 ? (
              <ShortcutKeyCombo keys={[String(index + 1)]} size="compact" />
            ) : null}
            {option}
            {index === recommended ? (
              <span className="text-3xs text-status-warning-text">
                {t('fleet.now.recommended', 'recommended')}
              </span>
            ) : null}
          </Button>
        ))}
        {options.length === 0 ? (
          <Button size="xs" variant="outline" onClick={() => actions.openTask(task)}>
            {t('fleet.now.answer', 'Answer…')}
          </Button>
        ) : null}
        {busy ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
        {need.item.kind === 'decision' && task.planning?.chats.length ? (
          <Button
            size="xs"
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => {
              const chat = task.planning?.chats.at(-1)
              if (chat) {
                actions.openChat(chat)
              }
            }}
          >
            {t('fleet.now.openChat', 'Open chat')}
          </Button>
        ) : null}
      </div>
    </>
  )
}

function CheckNeed({
  need,
  task,
  actions
}: {
  need: NowNeed
  task: FleetTaskSummary
  actions: NowActions
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, run] = useBusy()
  const [steps, setSteps] = useState<string[] | null>(null)
  const [failing, setFailing] = useState(false)
  const [note, setNote] = useState('')
  const known = task.check?.steps
  const toggleSteps = (): void => {
    if (steps) {
      setSteps(null)
      return
    }
    run(() => actions.loadSteps(task).then(setSteps))
  }
  const save = (outcome: CheckOutcome): void =>
    run(() => actions.checkResult(task, outcome, outcome === 'failed' ? note : ''))
  return (
    <>
      <div className="font-medium">
        {t('fleet.now.checkTitle', 'Check: {{title}}', { title: taskTitle(task.title) })}
      </div>
      <NeedMeta>
        <span className="font-mono text-2xs">{task.key}</span>
        {need.planName ? (
          <>
            <Dot />
            <span className="truncate">{need.planName}</span>
          </>
        ) : null}
        {known?.length ? (
          <>
            <Dot />
            <span>{t('fleet.now.steps', '{{count}} steps', { count: known.length })}</span>
          </>
        ) : null}
        <Dot />
        <span>{formatWhen(task.createdAt)}</span>
      </NeedMeta>
      {steps ? (
        <ol className="mt-2 list-decimal space-y-0.5 ps-5 text-xs text-foreground/90">
          {steps.length ? (
            steps.map((step, index) => <li key={index}>{step}</li>)
          ) : (
            <li className="list-none text-muted-foreground">
              {t('fleet.now.noSteps', 'No steps written down.')}
            </li>
          )}
        </ol>
      ) : null}
      {failing ? (
        <div className="mt-2 flex max-w-xl flex-col gap-1.5">
          <Textarea
            value={note}
            autoFocus
            rows={2}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t('fleet.now.failNote', 'What went wrong? (optional)')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                save('failed')
              } else if (event.key === 'Escape') {
                setFailing(false)
              }
            }}
          />
          <div className="flex justify-end gap-1.5">
            <Button size="xs" variant="ghost" disabled={busy} onClick={() => setFailing(false)}>
              {t('fleet.now.cancel', 'Cancel')}
            </Button>
            <Button size="xs" disabled={busy} onClick={() => save('failed')}>
              {t('fleet.now.markFailed', 'Mark failed')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="outline" disabled={busy} onClick={toggleSteps}>
            {steps
              ? t('fleet.now.hideSteps', 'Hide steps')
              : t('fleet.now.showSteps', 'Show steps')}
          </Button>
          <Button size="xs" variant="outline" disabled={busy} onClick={() => save('passed')}>
            {t('fleet.now.passed', 'Passed')}
          </Button>
          <Button size="xs" variant="outline" disabled={busy} onClick={() => setFailing(true)}>
            {t('fleet.now.failed', 'Failed…')}
          </Button>
          {busy ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
        </div>
      )}
    </>
  )
}

function PlanNeed({
  need,
  goal,
  actions
}: {
  need: NowNeed
  goal: FleetGoal
  actions: NowActions
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, run] = useBusy()
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const sendBack = (): void =>
    run(async () => {
      if (await actions.sendBack(goal, note)) {
        setWriting(false)
        setNote('')
      }
    })
  return (
    <>
      <div className="font-medium">
        {t('fleet.now.approvePlan', 'Approve plan: {{name}}', { name: goal.name })}
      </div>
      <NeedMeta>
        <span>
          {need.phases === 1
            ? t('fleet.now.onePhase', '1 phase')
            : t('fleet.now.phases', '{{count}} phases', { count: need.phases })}
        </span>
        {need.decisions ? (
          <>
            <Dot />
            <span>
              {need.decisions === 1
                ? t('fleet.now.oneDecisionInside', '1 decision inside')
                : t('fleet.now.decisionsInside', '{{count}} decisions inside', {
                    count: need.decisions
                  })}
            </span>
          </>
        ) : null}
        <AskedBy need={need} />
        <Dot />
        <span>{formatWhen(goal.createdAt)}</span>
      </NeedMeta>
      {goal.sentBack ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t('fleet.goalApproval.sentBackLine', 'Sent back: {{note}}', { note: goal.sentBack })}
        </p>
      ) : null}
      {writing ? (
        <div className="mt-2 flex max-w-xl flex-col gap-1.5">
          <Textarea
            value={note}
            autoFocus
            rows={2}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t('fleet.goalApproval.notePlaceholder', 'What should change?')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                sendBack()
              } else if (event.key === 'Escape') {
                setWriting(false)
              }
            }}
          />
          <div className="flex justify-end gap-1.5">
            <Button size="xs" variant="ghost" disabled={busy} onClick={() => setWriting(false)}>
              {t('fleet.goalApproval.cancel', 'Cancel')}
            </Button>
            <Button size="xs" disabled={busy || !note.trim()} onClick={sendBack}>
              {t('fleet.goalApproval.send', 'Send back')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="outline" onClick={() => actions.openPlan(goal.id)}>
            {t('fleet.now.readPlan', 'Read plan')}
          </Button>
          <Button size="xs" disabled={busy} onClick={() => run(() => actions.approve(goal))}>
            {t('fleet.goalApproval.approve', 'Approve')}
          </Button>
          <Button size="xs" variant="outline" disabled={busy} onClick={() => setWriting(true)}>
            {t('fleet.now.sendBack', 'Send back…')}
          </Button>
          {busy ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
        </div>
      )}
    </>
  )
}

export function NeedsYou({
  needs,
  actions
}: {
  needs: NowNeed[]
  actions: NowActions
}): React.JSX.Element {
  const t = useTranslate()
  const top = topDecision(needs)
  const topCount = Math.min(9, top?.decision?.options.length ?? 0)
  return (
    <section data-forca-now-needs>
      <SectionHead
        title={t('fleet.now.needsYou', 'Needs you')}
        count={needs.length}
        right={
          topCount > 0 ? (
            <>
              <ShortcutKeyCombo keys={['1']} size="compact" />
              {topCount > 1 ? (
                <>
                  –<ShortcutKeyCombo keys={[String(topCount)]} size="compact" />
                </>
              ) : null}
              <span className="ms-1">{t('fleet.now.answerTop', 'answer the top one')}</span>
            </>
          ) : null
        }
      />
      {needs.length ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {needs.map((need) => (
            <div
              key={needsYouKey(need.item)}
              className="flex items-start gap-2.5 border-s-2 border-s-status-warning px-3 py-2.5 text-[13px] [&+&]:border-t [&+&]:border-t-border"
            >
              {need.item.kind === 'plan' ? (
                <span
                  aria-hidden
                  className="inline-grid w-4 place-items-center text-status-warning"
                >
                  ◎
                </span>
              ) : (
                <KindIcon
                  kind={need.item.kind === 'decision' ? 'decision' : 'verify'}
                  className="mt-0.5"
                />
              )}
              <div className="min-w-0 flex-1">
                {need.item.kind === 'decision' ? (
                  <DecisionNeed
                    need={need}
                    task={need.item.task}
                    top={need.item.task === top}
                    actions={actions}
                  />
                ) : need.item.kind === 'check' ? (
                  <CheckNeed need={need} task={need.item.task} actions={actions} />
                ) : (
                  <PlanNeed need={need} goal={need.item.goal} actions={actions} />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          {t('fleet.now.nothingNeedsYou', 'Nothing waits on you.')}
        </p>
      )}
    </section>
  )
}
