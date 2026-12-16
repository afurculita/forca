// Forca fork: the recap's footer: which model writes the summary, its age, Refresh and Copy, and
// after how long away a return writes a recap into the chat. Recap now writes one on request, and
// Ask <agent> asks the agent itself in a side chat.
import type React from 'react'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import {
  isSessionRecapModel,
  SESSION_RECAP_AWAY_MINUTES,
  SESSION_RECAP_MODELS,
  type SessionRecapAwayMinutes,
  type SessionRecapModel,
  type SessionRecapSkip,
  type SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { useSessionRecapAge } from './SessionRecapParts'
import type { AskAgentRecap } from './use-ask-agent-recap'

export type SessionRecapFooterProps = {
  summary: SessionRecapSummary | null
  model: SessionRecapModel | null
  setModel: (model: SessionRecapModel) => void
  writing: boolean
  error: string | null
  /** The last refresh wrote nothing new (a Claude chat's cache went cold). */
  skipped?: SessionRecapSkip | null
  /** A Claude chat: its own agent writes the summary, so the model choice is only on or off. */
  byChat?: boolean
  refresh: (force?: boolean) => void
  markdown: () => string
  /** Opens the full recap panel; absent inside the panel itself. */
  onOpenPanel?: () => void
  /** After how many minutes away a return writes a recap into the chat (0: never). */
  awayMinutes?: SessionRecapAwayMinutes
  setAwayMinutes?: (minutes: SessionRecapAwayMinutes) => void
  /** Writes a recap row into the chat now. `blocked` says why it cannot. */
  recapNow?: { run: () => void; blocked: string | null }
  askAgent?: AskAgentRecap | null
}

export function SessionRecapFooter(props: SessionRecapFooterProps): React.JSX.Element {
  const t = useTranslate()
  const age = useSessionRecapAge()
  const labels: Record<SessionRecapModel, string> = {
    haiku: t('fleet.sessionRecap.modelHaiku', 'Haiku (fast)'),
    sonnet: t('fleet.sessionRecap.modelSonnet', 'Sonnet'),
    opus: t('fleet.sessionRecap.modelOpus', 'Opus'),
    off: t('fleet.sessionRecap.modelOff', 'Off (facts only)')
  }
  const copy = (): void => {
    void navigator.clipboard
      .writeText(props.markdown())
      .then(() => toast.success(t('fleet.sessionRecap.copied', 'Recap copied as Markdown')))
  }
  const status = props.writing
    ? t('fleet.sessionRecap.writing', 'Writing summary…')
    : props.summary
      ? t('fleet.sessionRecap.updated', 'Updated {{age}}', { age: age(props.summary.at) })
      : null
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Sparkles className="size-3" />
        {t('fleet.sessionRecap.summaryBy', 'Summary by')}
        {props.byChat ? (
          <ChatModelSelect model={props.model} setModel={props.setModel} />
        ) : (
          <Select
            value={props.model ?? undefined}
            onValueChange={(value) => isSessionRecapModel(value) && props.setModel(value)}
          >
            <SelectTrigger size="xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SESSION_RECAP_MODELS.map((model) => (
                <SelectItem key={model} value={model}>
                  {labels[model]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </span>
      {status ? <span>{status}</span> : null}
      {props.model !== 'off' ? (
        <Button
          variant="link"
          size="inlineText"

          disabled={props.writing}
          onClick={() => props.refresh(true)}
        >
          {props.summary
            ? t('fleet.sessionRecap.refresh', 'Refresh')
            : t('fleet.sessionRecap.write', 'Write summary')}
        </Button>
      ) : null}
      {props.onOpenPanel ? (
        <Button variant="link" size="inlineText" onClick={props.onOpenPanel}>
          {t('fleet.sessionRecap.openPanel', 'Open full recap')}
        </Button>
      ) : null}
      {props.recapNow ? (
        <Button
          variant="link"
          size="inlineText"
          disabled={props.recapNow.blocked !== null}
          title={
            props.recapNow.blocked ??
            t(
              'fleet.sessionRecap.nowHint',
              'Write a recap of this chat into it, since the last one'
            )
          }
          onClick={props.recapNow.run}
        >
          {t('fleet.sessionRecap.recapNow', 'Recap now')}
        </Button>
      ) : null}
      {props.askAgent ? (
        <Button
          variant="link"
          size="inlineText"
          disabled={props.askAgent.blocked !== null}
          title={props.askAgent.blocked ?? props.askAgent.hint}
          onClick={props.askAgent.run}
        >
          {props.askAgent.label}
        </Button>
      ) : null}
      <Button variant="link" size="inlineText" onClick={copy}>
        {t('fleet.sessionRecap.copy', 'Copy as Markdown')}
      </Button>
      {props.awayMinutes !== undefined && props.setAwayMinutes ? (
        <AwayMinutesSelect value={props.awayMinutes} onChange={props.setAwayMinutes} />
      ) : null}
      {props.skipped && !props.writing ? (
        <span className="w-full">
          {props.skipped === 'not-running'
            ? t(
                'fleet.sessionRecap.skippedStopped',
                'No new summary: Claude is not running in this chat. It comes back after your next message.'
              )
            : t(
                'fleet.sessionRecap.skippedCold',
                "No new summary: Claude's cache for this chat has gone cold, so a recap would read the whole chat again at full price. It comes back after the next turn."
              )}
        </span>
      ) : null}
      {props.error ? (
        <span className="w-full text-destructive" title={props.error}>
          {t('fleet.sessionRecap.failed', 'Summary failed: {{error}}', { error: props.error })}
        </span>
      ) : null}
      {props.askAgent?.error ? (
        <span className="w-full text-destructive">{props.askAgent.error}</span>
      ) : null}
    </div>
  )
}

/** In a Claude chat the chat's own Claude writes the summary; the choice is on or off. Turning it
 *  on keeps the model other chats use, Haiku when none was picked. */
function ChatModelSelect({
  model,
  setModel
}: {
  model: SessionRecapModel | null
  setModel: (model: SessionRecapModel) => void
}): React.JSX.Element {
  const t = useTranslate()
  const on = model !== null && model !== 'off'
  return (
    <Select
      value={model === null ? undefined : on ? 'chat' : 'off'}
      onValueChange={(value) => {
        if (value === 'off') {
          setModel('off')
        } else if (!on) {
          setModel('haiku')
        }
      }}
    >
      <SelectTrigger size="xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="chat">
          {t('fleet.sessionRecap.modelChat', "This chat's Claude")}
        </SelectItem>
        <SelectItem value="off">{t('fleet.sessionRecap.modelOff', 'Off (facts only)')}</SelectItem>
      </SelectContent>
    </Select>
  )
}

function AwayMinutesSelect({
  value,
  onChange
}: {
  value: SessionRecapAwayMinutes
  onChange: (minutes: SessionRecapAwayMinutes) => void
}): React.JSX.Element {
  const t = useTranslate()
  const label = (minutes: SessionRecapAwayMinutes): string =>
    minutes === 0
      ? t('fleet.sessionRecap.awayNever', 'Never')
      : t('fleet.sessionRecap.awayAfter', 'After {{n}} min away', { n: minutes })
  return (
    <span className="inline-flex items-center gap-1">
      {t('fleet.sessionRecap.awayLabel', 'Recap when back:')}
      <Select
        value={String(value)}
        onValueChange={(next) => {
          const minutes = SESSION_RECAP_AWAY_MINUTES.find((m) => String(m) === next)
          if (minutes !== undefined) {
            onChange(minutes)
          }
        }}
      >
        <SelectTrigger size="xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SESSION_RECAP_AWAY_MINUTES.map((minutes) => (
            <SelectItem key={minutes} value={String(minutes)}>
              {label(minutes)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </span>
  )
}
