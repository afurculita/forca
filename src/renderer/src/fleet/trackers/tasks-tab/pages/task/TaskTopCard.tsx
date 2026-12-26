// Forca fork (FOR-545): the card that says where a task stands: the question to answer, the check
// to run, the live chat, or the handoff it finished with (fleet/plans/tasks-redesign.md).
import { useState } from 'react'
import type React from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type {
  CheckOutcome,
  TaskCheck,
  TaskDecision
} from '../../../../../../../shared/fleet/trackers/task-history'
import { actorName, formatWhen } from '../../ui/task-glyphs'
import { ChatCard, SectionLabel } from './task-page-parts'
import { handoffParts, type Handoff } from './task-page-model'

const CARD = 'flex flex-col gap-2.5 rounded-lg border border-border bg-card p-3'

function CardHead({ title, aside }: { title: string; aside?: React.ReactNode }): React.JSX.Element {
  return (
    <SectionLabel>
      <span className="flex-1">{title}</span>
      {aside ? (
        <span className="text-2xs font-normal normal-case tracking-normal">{aside}</span>
      ) : null}
    </SectionLabel>
  )
}

export function HandoffCard({ handoff }: { handoff: Handoff }): React.JSX.Element {
  const t = useTranslate()
  const parts = handoffParts(handoff.text)
  const labels = {
    shipped: t('fleet.handoff.shipped', 'Shipped'),
    left: t('fleet.handoff.left', 'Left'),
    watch: t('fleet.handoff.watch', 'Watch')
  }
  return (
    <section className={CARD} data-forca-task-handoff>
      <CardHead
        title={t('fleet.handoff.title', 'Handoff')}
        aside={t('fleet.handoff.by', 'by {{who}} · {{when}}', {
          who: actorName(handoff.actor),
          when: formatWhen(handoff.at)
        })}
      />
      {parts?.length ? (
        <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
          {parts.map((part, index) => (
            <div key={index} className="contents">
              <dt
                className={cn(
                  'pt-0.5 text-2xs font-semibold uppercase tracking-wider text-muted-foreground',
                  part.label === 'watch' && 'text-status-warning-text'
                )}
              >
                {labels[part.label]}
              </dt>
              <dd className="min-w-0 text-foreground">{part.text}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="text-sm">
          <CommentMarkdownAsync content={handoff.text} />
        </div>
      )}
    </section>
  )
}

export function LiveChatCard({
  chat,
  onOpen
}: {
  chat: ChatFacts
  onOpen: (sessionId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section className={CARD} data-forca-task-live-chat>
      <CardHead
        title={
          chat.state === 'waiting'
            ? t('fleet.taskPage.waitsOnYou', 'Waits on you')
            : t('fleet.taskPage.workingNow', 'Working now')
        }
        aside={
          chat.startedAt
            ? t('fleet.taskPage.since', 'since {{when}}', { when: formatWhen(chat.startedAt) })
            : null
        }
      />
      <ChatCard sessionId={chat.sessionId} chat={chat} onOpen={onOpen} />
    </section>
  )
}

/** "(2) In the task file", the answer text an option makes; old tasks' answers read the same. */
export const optionAnswerText = (index: number, option: string) => `(${index + 1}) ${option}`

export function DecisionCard({
  decision,
  onAnswer,
  firstOptionRef
}: {
  decision: TaskDecision
  onAnswer: (text: string) => Promise<boolean>
  firstOptionRef?: React.Ref<HTMLButtonElement>
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState<number | 'text' | null>(null)
  const [writing, setWriting] = useState(decision.options.length === 0)
  const [text, setText] = useState('')
  const answer = (value: string, which: number | 'text') => {
    setBusy(which)
    void onAnswer(value).then((saved) => {
      setBusy(null)
      if (saved) {
        setText('')
      }
    })
  }
  return (
    <section className={CARD} data-forca-task-decision>
      <CardHead title={t('fleet.decision.title', 'Your answer')} />
      {decision.options.length ? (
        <div className="flex flex-col gap-1.5">
          {decision.options.map((option, index) => (
            <button
              key={index}
              ref={index === 0 ? firstOptionRef : undefined}
              type="button"
              disabled={busy !== null}
              onClick={() => answer(optionAnswerText(index, option), index)}
              className="flex items-start gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-left text-sm hover:bg-accent disabled:opacity-60"
            >
              <span className="w-4 shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                {busy === index ? <Loader2 className="size-3.5 animate-spin" /> : index + 1}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
              {decision.recommended === index ? (
                <span className="shrink-0 text-2xs leading-5 text-muted-foreground">
                  {t('fleet.decision.recommended', 'recommended')}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
      {writing ? (
        <div className="flex flex-col gap-1.5">
          <Textarea
            value={text}
            rows={2}
            autoFocus={decision.options.length > 0}
            placeholder={t('fleet.decision.placeholder', 'Write your answer')}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && text.trim()) {
                event.preventDefault()
                answer(text, 'text')
              }
            }}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null || !text.trim()}
              onClick={() => answer(text, 'text')}
            >
              {busy === 'text' ? <Loader2 className="animate-spin" /> : null}
              {t('fleet.decision.answer', 'Answer')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          className="self-start text-muted-foreground"
          onClick={() => setWriting(true)}
        >
          {t('fleet.decision.other', 'Other answer…')}
        </Button>
      )}
    </section>
  )
}

export function CheckCard({
  check,
  onResult
}: {
  check: TaskCheck
  onResult: (outcome: CheckOutcome, note: string) => Promise<boolean>
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState<CheckOutcome | null>(null)
  const [failing, setFailing] = useState(false)
  const [note, setNote] = useState('')
  const save = (outcome: CheckOutcome) => {
    setBusy(outcome)
    void onResult(outcome, outcome === 'failed' ? note : '').then(() => setBusy(null))
  }
  return (
    <section className={CARD} data-forca-task-check>
      <CardHead title={t('fleet.check.title', 'Check these steps')} />
      {check.steps.length ? (
        <ol className="flex list-decimal flex-col gap-1 ps-5 text-sm text-foreground marker:text-muted-foreground">
          {check.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      ) : null}
      {failing ? (
        <Textarea
          value={note}
          rows={2}
          autoFocus
          placeholder={t('fleet.check.failNote', 'What went wrong?')}
          onChange={(event) => setNote(event.target.value)}
        />
      ) : null}
      <div className="flex gap-2">
        {failing ? (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => save('failed')}
            >
              {busy === 'failed' ? <Loader2 className="animate-spin" /> : null}
              {t('fleet.check.saveFailed', 'Save as failed')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setFailing(false)}>
              {t('fleet.check.cancel', 'Cancel')}
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" disabled={busy !== null} onClick={() => save('passed')}>
              {busy === 'passed' ? <Loader2 className="animate-spin" /> : null}
              {t('fleet.check.passed', 'Passed')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => setFailing(true)}
            >
              {t('fleet.check.failed', 'Failed…')}
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
