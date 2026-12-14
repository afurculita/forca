// Forca fork: an agent state in words, shared by the recap strip and panel.
import { useTranslate } from '@/i18n/use-translate'
import type { SessionRecapAgentState } from '../../../../shared/fleet/session-recap/session-recap-types'

export function useSessionRecapStateWords(): Record<SessionRecapAgentState, string> {
  const t = useTranslate()
  return {
    working: t('fleet.sessionRecap.stateWorking', 'running'),
    idle: t('fleet.sessionRecap.stateIdle', 'waiting'),
    done: t('fleet.sessionRecap.stateDone', 'done'),
    failed: t('fleet.sessionRecap.stateFailed', 'failed'),
    stopped: t('fleet.sessionRecap.stateStopped', 'stopped')
  }
}
