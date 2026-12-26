// Forca fork: Pause, Freeze and Resume for the chat in scope, with a toast when the host refuses.
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import type {
  SessionFreezeRefusal,
  SessionPauseLevel,
  SessionPauseState
} from '../../../../shared/fleet/session-pause/session-pause-types'
import { pauseChat, resumeChat, useSessionPause } from './session-pause-client'
import { useSessionPauseChat } from './ForcaSessionPauseScope'

export type SessionPauseActions = {
  pause: SessionPauseState | null
  hold: () => void
  freeze: () => void
  resume: () => void
}

export function useFreezeRefusalText(): (reason: SessionFreezeRefusal) => string {
  const t = useTranslate()
  return (reason) =>
    reason === 'unsupported-platform'
      ? t('fleet.sessionPause.freezeUnsupported', 'Freeze is not available on Windows yet.')
      : t('fleet.sessionPause.freezeShared', 'It can only hold: its agent process is shared.')
}

export function useSessionPauseActions(): SessionPauseActions | null {
  const t = useTranslate()
  const chat = useSessionPauseChat()
  const pause = useSessionPause(chat?.sessionId ?? null)
  const refusalText = useFreezeRefusalText()
  if (!chat) {
    return null
  }
  const failed = (error: unknown) =>
    toast.error(t('fleet.sessionPause.failed', 'Could not change the pause'), {
      description: error instanceof Error ? error.message : String(error)
    })
  const set = (level: SessionPauseLevel) =>
    void pauseChat(chat.target, chat.sessionId, level)
      .then((next) => {
        if (level === 'freeze' && next.freezeRefused) {
          toast(refusalText(next.freezeRefused))
        }
      })
      .catch(failed)
  return {
    pause,
    hold: () => set('hold'),
    freeze: () => set('freeze'),
    resume: () => void resumeChat(chat.target, chat.sessionId).catch(failed)
  }
}
