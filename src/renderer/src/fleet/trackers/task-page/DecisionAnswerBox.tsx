// Forca fork: answer a Decide task where it shows: pick an option or write an answer. The answer is
// saved as a comment, the task is done, and the chat that asked gets it (work-in-forca.md, phase C).
import { useMemo, useState } from 'react'
import type React from 'react'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { decisionChoices, optionAnswer } from '../../../../../shared/fleet/trackers/decision-answer'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { answerDecision } from '../sidebar/answer-decision'

export function DecisionAnswerBox({
  client,
  task,
  compact = false,
  onAnswered
}: {
  client: FleetTrackersClient
  task: FleetTask
  /** The sidebar's narrow version. */
  compact?: boolean
  onAnswered?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const choices = useMemo(() => decisionChoices(task.descriptionMarkdown), [task])
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (): Promise<void> => {
    setBusy(true)
    const saved = await answerDecision(client, task, answer)
    setBusy(false)
    if (saved) {
      setAnswer('')
      onAnswered?.()
    }
  }
  return (
    <div
      data-forca-decision-answer
      className={cn(
        'flex flex-col gap-1.5 rounded-md border border-border bg-muted/30',
        compact ? 'p-1.5' : 'p-3'
      )}
    >
      {compact ? null : (
        <div className="text-xs font-medium">{t('fleet.decision.title', 'Your answer')}</div>
      )}
      {choices.options.map((option) => {
        const text = optionAnswer(option)
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={answer === text}
            onClick={() => setAnswer(text)}
            className={cn(
              'flex items-start gap-1.5 rounded-md border px-2 py-1 text-left hover:bg-accent',
              compact ? 'text-[11.5px]' : 'text-xs',
              answer === text ? 'border-primary bg-accent' : 'border-border bg-background'
            )}
          >
            <span className="shrink-0 font-mono text-muted-foreground">{option.id}</span>
            <span className="min-w-0 flex-1">{option.text}</span>
            {choices.recommended === option.id ? (
              <span className="shrink-0 rounded bg-primary/10 px-1 text-[10px] text-primary">
                {t('fleet.decision.recommended', 'recommended')}
              </span>
            ) : null}
          </button>
        )
      })}
      <Textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder={
          choices.options.length
            ? t('fleet.decision.placeholderWithOptions', 'Pick one, or write your own answer')
            : t('fleet.decision.placeholder', 'Write your answer')
        }
        rows={compact ? 2 : 3}
        className={compact ? 'min-h-0 text-[12px]' : 'text-sm'}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            void submit()
          }
        }}
      />
      <div className="flex justify-end">
        <Button size="sm" disabled={busy || !answer.trim()} onClick={() => void submit()}>
          {t('fleet.decision.answer', 'Answer')}
        </Button>
      </div>
    </div>
  )
}
