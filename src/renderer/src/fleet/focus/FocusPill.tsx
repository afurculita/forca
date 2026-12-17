// Forca fork: the Focus pill in the title bar (fleet/plans/focus-tools.md). Idle it is a small
// target; during a session it shows a ring filling up, the time left and the task.
import { ChevronRight, Target } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  focusPhaseAt,
  focusPhaseLeftMs,
  focusPhaseProgress,
  formatFocusClock
} from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { moodAccent, moodGradient } from './focus-look'
import { FocusRunningPanel } from './FocusRunningPanel'
import { FocusStartPanel } from './FocusStartPanel'
import { FocusSitesPanel } from './FocusSitesPanel'
import { useFocusSites } from './focus-sites-store'
import { focusLockedAt } from '../../../../shared/fleet/focus/focus-sites'
import { useFocusNow } from './use-focus-now'
import './focus.css'

export function ForcaFocusPill(): React.JSX.Element {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const open = useFocus((state) => state.popoverOpen)
  const setPopoverOpen = useFocus((state) => state.setPopoverOpen)
  const [view, setView] = useState<'main' | 'sites'>('main')
  const ruleCount = useFocusSites((state) => Object.keys(state.rules).length)
  const setOpen = (next: boolean): void => {
    setPopoverOpen(next)
    if (!next) {
      setView('main')
    }
  }
  const now = useFocusNow()
  const phase = session ? focusPhaseAt(session, now) : null
  const pillStyle: CSSProperties & { '--forca-focus-accent'?: string } = session
    ? {
        ...(phase === 'focus' ? moodGradient(session.mood) : {}),
        '--forca-focus-accent': moodAccent(session.mood)
      }
    : {}
  const ringStyle: CSSProperties & { '--forca-focus-progress'?: number } = session
    ? { '--forca-focus-progress': focusPhaseProgress(session, now) }
    : {}

  const trigger = !session ? (
    <button
      type="button"
      className="sidebar-toggle"
      aria-label={t('fleet.focus.open', 'Focus')}
      data-forca-focus-pill="idle"
    >
      <Target size={14} />
    </button>
  ) : (
    <button
      type="button"
      className="ml-1"
      style={pillStyle}
      data-forca-focus-break-look={phase === 'focus' ? undefined : ''}
      data-forca-focus-pill={phase ?? 'idle'}
    >
      <span data-forca-focus-ring="" style={ringStyle} />
      <span>
        {phase === 'focus'
          ? formatFocusClock(focusPhaseLeftMs(session, now))
          : phase === 'break'
            ? t('fleet.focus.breakClock', 'Break {{clock}}', {
                clock: formatFocusClock(focusPhaseLeftMs(session, now))
              })
            : t('fleet.focus.breakOver', 'Break is over')}
      </span>
      {phase === 'focus' && session.task && (
        <span className="min-w-0 truncate font-medium opacity-90">· {session.task}</span>
      )}
    </button>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        </TooltipTrigger>
        {!open && (
          <TooltipContent side="bottom" sideOffset={6}>
            {t('fleet.focus.tooltip', 'Focus (⌥⇧⌘F)')}
          </TooltipContent>
        )}
      </Tooltip>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-72"
        data-forca-focus-popover=""
        // Focus going back to the pill would open its tooltip under the closed popover.
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {view === 'sites' ? (
          <FocusSitesPanel locked={focusLockedAt(session, now)} onBack={() => setView('main')} />
        ) : (
          <>
            {session ? <FocusRunningPanel session={session} now={now} /> : <FocusStartPanel />}
            <button
              type="button"
              className="mt-2.5 flex w-full items-center justify-between rounded-md px-1 py-1 text-[11.5px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              onClick={() => setView('sites')}
              data-forca-focus-open-sites=""
            >
              <span>
                {t('fleet.focus.sitesLink', 'Distracting sites: {{number}}', { number: ruleCount })}
              </span>
              <ChevronRight size={12} />
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
