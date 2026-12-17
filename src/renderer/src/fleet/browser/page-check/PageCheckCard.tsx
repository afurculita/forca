import { ImageIcon, LoaderCircle, MonitorCheck, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { chatPaneKey } from '../../../../../shared/agent-session/view/chat-pane-address'
import type { FleetPageShot } from '../../../../../shared/fleet/page-check'
import {
  hasPageCheckProblems,
  pageCheckProblems
} from '../../../../../shared/fleet/page-check-prompt'
import { pageCheckSummary, sendPageCheckWithToast } from './page-check-send'
import { setPageCheck, usePageCheck } from './page-check-store'

function Shot({ shot, label }: { shot: FleetPageShot | null; label: string }): React.JSX.Element {
  return (
    <figure className="m-0 flex min-w-0 flex-1 flex-col gap-1" title={shot?.path}>
      {shot?.thumbnail ? (
        <img
          src={shot.thumbnail}
          alt={label}
          className="aspect-video w-full rounded-md border border-border object-cover object-left-top"
        />
      ) : (
        <div className="flex aspect-video w-full items-center justify-center rounded-md border border-border bg-muted">
          <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
        </div>
      )}
      <figcaption className="text-[11px] text-muted-foreground">{label}</figcaption>
    </figure>
  )
}

/**
 * Forca fork (LOCAL-268): at the end of an agent's chat, the check of the workspace's local page
 * after the agent's turn changed files: what went wrong after a reload, before and after
 * screenshots, and a button that hands it all to the agent.
 */
export function PageCheckCard({
  sessionId
}: {
  sessionId: string | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const paneKey = sessionId ? chatPaneKey(sessionId) : null
  const entry = usePageCheck(paneKey)
  if (!paneKey || !entry) {
    return null
  }
  const problems = entry.phase === 'ready' ? pageCheckProblems(entry.result) : null
  const bad = problems ? hasPageCheckProblems(problems) : false
  return (
    <div
      data-fleet-page-check={entry.phase === 'ready' ? (bad ? 'problems' : 'clean') : 'checking'}
      role="group"
      aria-label={t('fleet.pageCheck.label', 'Page check after this turn')}
      className="mt-2 rounded-lg border border-border bg-card px-3 py-2.5 text-[12.5px] text-card-foreground"
    >
      <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        <MonitorCheck className="size-3.5" aria-hidden />
        {t('fleet.pageCheck.kind', 'Page check')}
      </div>
      {entry.phase === 'checking' ? (
        <div className="mt-1 flex items-center gap-1.5 text-muted-foreground">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          {t('fleet.pageCheck.checking', 'Reloading the page to check the agent’s edits…')}
        </div>
      ) : (
        <>
          <div className={cn('mt-1 font-medium', bad && 'text-destructive')}>
            {problems ? pageCheckSummary(t, problems) : null}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">{entry.result.url}</div>
          <div className="mt-2 flex gap-2">
            <Shot shot={entry.before} label={t('fleet.pageCheck.before', 'Before')} />
            <Shot shot={entry.result.after} label={t('fleet.pageCheck.after', 'After')} />
          </div>
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <Button size="xs" variant="ghost" onClick={() => setPageCheck(paneKey, null)}>
              {t('fleet.pageCheck.dismiss', 'Dismiss')}
            </Button>
            <Button
              size="xs"
              variant={bad ? 'default' : 'outline'}
              onClick={() => sendPageCheckWithToast(paneKey)}
            >
              <Send />
              {t('fleet.pageCheck.send', 'Send to agent')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
