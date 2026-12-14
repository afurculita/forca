// Forca fork: the "while you were away" card under the recap strip.
import type React from 'react'
import { X } from 'lucide-react'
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
  SESSION_RECAP_AWAY_MINUTES,
  type SessionRecapAwayMinutes
} from '../../../../shared/fleet/session-recap/session-recap-types'
import type { SessionRecapAway } from './use-session-recap-away'
import {
  SessionRecapAgentsPill,
  SessionRecapDoneList,
  SessionRecapFilesPill,
  useSessionRecapAge
} from './SessionRecapParts'
import { OrcaMascot } from '../mascot/OrcaMascot'

export function SessionRecapAwayCard({
  away,
  awayMinutes,
  setAwayMinutes,
  onShowChanges
}: {
  away: SessionRecapAway
  awayMinutes: SessionRecapAwayMinutes
  setAwayMinutes: (minutes: SessionRecapAwayMinutes) => void
  onShowChanges: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const age = useSessionRecapAge()
  const label = (minutes: SessionRecapAwayMinutes): string =>
    minutes === 0
      ? t('fleet.sessionRecap.awayNever', 'Never')
      : t('fleet.sessionRecap.awayAfter', 'After {{n}} min away', { n: minutes })
  return (
    <div
      data-forca-session-recap-away
      className="mx-3.5 my-2 rounded-md border border-border bg-card px-3 py-2 text-[12.5px] text-card-foreground"
    >
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {t('fleet.sessionRecap.awayTitle', 'Since you left · {{age}} · {{count}} prompts', {
            age: age(away.since),
            count: away.prompts
          })}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          className="ms-auto"
          aria-label={t('fleet.sessionRecap.awayDismiss', 'Got it')}
          onClick={away.dismiss}
        >
          <X />
        </Button>
      </div>
      {away.catchUp ? (
        <div className="mt-1 flex items-start gap-2.5">
          {away.catchUp.done.length ? (
            <OrcaMascot pose="done" size={40} className="mt-0.5" />
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="font-semibold leading-snug">{away.catchUp.headline}</div>
            {away.catchUp.done.length ? (
              <div className="mt-1.5">
                <SessionRecapDoneList items={away.catchUp.done} />
              </div>
            ) : null}
          </div>
        </div>
      ) : away.writing ? (
        <div className="mt-1 flex items-center gap-2 text-muted-foreground">
          <OrcaMascot pose="working" size={28} />
          <span className="min-w-0">
            {t('fleet.sessionRecap.awayWriting', 'Writing a catch-up…')}
          </span>
        </div>
      ) : away.error ? (
        <div className="mt-1 flex items-center gap-2 text-destructive">
          <OrcaMascot pose="stuck" size={22} still />
          <span className="min-w-0">
            {t('fleet.sessionRecap.failed', 'Summary failed: {{error}}', { error: away.error })}
          </span>
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <SessionRecapFilesPill facts={away.facts} />
        <SessionRecapAgentsPill facts={away.facts} />
        {away.facts.files.length ? (
          <Button variant="link" size="inlineText" onClick={onShowChanges}>
            {t('fleet.sessionRecap.awayShowChanges', 'Show these changes')}
          </Button>
        ) : null}
        <span className="ms-auto">
          <Select
            value={String(awayMinutes)}
            onValueChange={(value) => {
              const minutes = SESSION_RECAP_AWAY_MINUTES.find((m) => String(m) === value)
              if (minutes !== undefined) {
                setAwayMinutes(minutes)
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
      </div>
    </div>
  )
}
