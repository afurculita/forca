// Forca fork: the composer button beside Stop: Pause while the agent works, Freeze while it holds,
// Resume once frozen (or when it cannot freeze).
import { Pause, Play, Snowflake } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatComposerControl } from '@/components/native-chat/composer/controls/NativeChatComposerToolbar'
import type { SessionPauseState } from '../../../../shared/fleet/session-pause/session-pause-types'
import { useSessionPauseActions } from './use-session-pause-actions'

export function useForcaSessionPauseControl(isWorking: boolean): NativeChatComposerControl[] {
  const actions = useSessionPauseActions()
  if (!actions || (!isWorking && !actions.pause)) {
    return []
  }
  return [
    {
      id: 'forca-pause',
      content: (
        <SessionPauseButton
          pause={actions.pause}
          onHold={actions.hold}
          onFreeze={actions.freeze}
          onResume={actions.resume}
        />
      )
    }
  ]
}

export function SessionPauseButton({
  pause,
  onHold,
  onFreeze,
  onResume
}: {
  pause: SessionPauseState | null
  onHold: () => void
  onFreeze: () => void
  onResume: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const next = !pause
    ? {
        label: t(
          'fleet.sessionPause.pauseButton',
          'Pause: let running commands finish, start nothing new'
        ),
        Icon: Pause,
        run: onHold
      }
    : pause.level === 'hold' && !pause.freezeRefused
      ? {
          label: t(
            'fleet.sessionPause.freezeButton',
            'Freeze: stop everything this chat runs, right now'
          ),
          Icon: Snowflake,
          run: onFreeze
        }
      : { label: t('fleet.sessionPause.resumeButton', 'Resume'), Icon: Play, run: onResume }
  const { Icon } = next
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="chat-ghost"
          size="icon-sm"
          aria-label={next.label}
          data-forca-pause-action={pause ? pause.level : 'none'}
          onMouseDown={(event) => event.preventDefault()}
          onClick={next.run}
        >
          <Icon className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {next.label}
      </TooltipContent>
    </Tooltip>
  )
}
