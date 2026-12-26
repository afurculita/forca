// Forca fork: a small pause or snowflake mark on a paused chat's sidebar row.
import { Pause, Snowflake } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useSessionPause } from './session-pause-client'

export function ChatPauseMark({
  sessionId
}: {
  sessionId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const pause = useSessionPause(sessionId)
  if (!pause) {
    return null
  }
  const frozen = pause.level === 'freeze'
  const Icon = frozen ? Snowflake : Pause
  const label = frozen
    ? t('fleet.sessionPause.markFrozen', 'Frozen')
    : t('fleet.sessionPause.markPaused', 'Paused')
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-forca-chat-pause-mark={pause.level}
      className="flex size-4 shrink-0 items-center justify-center text-muted-foreground"
    >
      <Icon className="size-3" />
    </span>
  )
}
