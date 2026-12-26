// Forca fork: the line above the composer while a chat is paused: how long, and Freeze now / Resume.
import { useEffect, useState } from 'react'
import { Pause, Snowflake } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { SessionPauseState } from '../../../../shared/fleet/session-pause/session-pause-types'
import { useFreezeRefusalText, useSessionPauseActions } from './use-session-pause-actions'

const TICK_MS = 30_000

function useMinutesSince(since: number | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (since === null) {
      return
    }
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [since])
  return since === null ? 0 : Math.max(0, Math.floor((now - since) / 60_000))
}

export function ForcaSessionPauseBar(): React.JSX.Element | null {
  const actions = useSessionPauseActions()
  const pause = actions?.pause ?? null
  const minutes = useMinutesSince(pause?.since ?? null)
  if (!actions || !pause) {
    return null
  }
  return (
    <SessionPauseBarView
      pause={pause}
      minutes={minutes}
      onFreeze={actions.freeze}
      onResume={actions.resume}
    />
  )
}

export function SessionPauseBarView({
  pause,
  minutes,
  onFreeze,
  onResume
}: {
  pause: SessionPauseState
  minutes: number
  onFreeze: () => void
  onResume: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const refusalText = useFreezeRefusalText()
  const frozen = pause.level === 'freeze'
  const level = frozen
    ? t('fleet.sessionPause.frozenFor', 'Frozen {{minutes}} min', { minutes })
    : minutes > 0
      ? t('fleet.sessionPause.pausedFor', 'Paused {{minutes}} min', { minutes })
      : t('fleet.sessionPause.pausedNow', 'Paused')
  const workers = pause.workers ?? 0
  const label =
    workers === 0
      ? level
      : workers === 1
        ? t('fleet.sessionPause.withWorker', '{{level}} with 1 worker', { level })
        : t('fleet.sessionPause.withWorkers', '{{level}} with {{count}} workers', {
            level,
            count: workers
          })
  const detail = pause.pausedBy
    ? t('fleet.sessionPause.pausedByParent', 'Paused with the chat that started it.')
    : frozen
      ? t('fleet.sessionPause.frozenDetail', 'Everything it runs is stopped where it was.')
      : pause.freezeRefused
        ? refusalText(pause.freezeRefused)
        : t('fleet.sessionPause.heldDetail', 'Running commands finish, then it waits.')
  const Icon = frozen ? Snowflake : Pause
  return (
    <div
      data-forca-session-pause={pause.level}
      className="mt-2 flex shrink-0 items-center gap-2 border-t border-border bg-card/60 py-1.5 ps-3.5 pe-2 text-[12.5px] text-card-foreground"
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="shrink-0 font-medium">{label}</span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground" title={detail}>
        {detail}
      </span>
      {frozen || pause.freezeRefused ? null : (
        <Button type="button" variant="ghost" size="xs-compact" onClick={onFreeze}>
          {t('fleet.sessionPause.freezeNow', 'Freeze now')}
        </Button>
      )}
      <Button
        type="button"
        variant="secondary"
        size="xs-compact"
        title={t('fleet.sessionPause.resumeHint', 'Sending a message resumes it too.')}
        onClick={onResume}
      >
        {t('fleet.sessionPause.resume', 'Resume')}
      </Button>
    </div>
  )
}
