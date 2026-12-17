// Forca fork: while a recap is written into the chat ("since you left" or Recap now), or when it
// failed, one line above the recap bar says so. The recap itself is a row in the chat (SessionRecapChatRow).
import type React from 'react'
import { History, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { SessionRecapAway } from './use-session-recap-away'

export function SessionRecapAwayStatus({
  away,
  asked = false
}: {
  away: Pick<SessionRecapAway, 'writing' | 'error' | 'dismiss'>
  /** You asked for this recap, rather than coming back to the chat. */
  asked?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!away.writing && !away.error) {
    return null
  }
  return (
    <div
      data-forca-session-recap-away
      className="flex shrink-0 items-center gap-2 border-t border-border bg-card/60 px-3.5 py-1 text-[12px]"
    >
      {away.writing ? (
        <>
          <History className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">
            {asked
              ? t('fleet.sessionRecap.nowWritingLine', 'Writing a recap of this chat…')
              : t(
                  'fleet.sessionRecap.awayWriting',
                  'Writing a recap of what happened while you were away…'
                )}
          </span>
        </>
      ) : (
        <>
          <TriangleAlert className="size-3.5 shrink-0 text-destructive" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-destructive" title={away.error ?? ''}>
            {t('fleet.sessionRecap.failed', 'Summary failed: {{error}}', { error: away.error })}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t('fleet.sessionRecap.awayDismiss', 'Got it')}
            onClick={away.dismiss}
          >
            <X />
          </Button>
        </>
      )}
    </div>
  )
}
