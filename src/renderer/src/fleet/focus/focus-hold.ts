// Forca fork: agent quiet. While a focus session runs, agent notices (banner, sound, phone push,
// tray dot) wait for the break card instead. An agent asking you something still gets through.
import { useAppStore } from '@/store'
import { isAgentNeedsInputAlert } from '../../../../shared/notifications/mobile-push-alert'
import { getDefaultNotificationSettings } from '../../../../shared/notifications/notification-settings-defaults'
import { isNotificationSourceEnabled } from '../../../../shared/notifications/notification-source-gate'
import type {
  NotificationDispatchRequest,
  NotificationDispatchResult
} from '../../../../shared/notifications/notification-settings-types'
import { focusHoldsNotice, type FocusHeldKind } from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'

/** What a held notice reports back: muted, like a workspace whose notices are off. */
export const FOCUS_HELD_RESULT: NotificationDispatchResult = {
  delivered: false,
  reason: 'host-muted'
}

const FAILED_OUTCOMES = new Set(['failure', 'interruption'])

function heldKind(request: NotificationDispatchRequest): FocusHeldKind {
  if (request.source === 'terminal-bell') {
    return 'bell'
  }
  if (
    request.agentFailure ||
    (request.agentTurnOutcome && FAILED_OUTCOMES.has(request.agentTurnOutcome))
  ) {
    return 'failed'
  }
  return 'done'
}

/** True when the focus session keeps this notice for the break; the caller then delivers nothing. */
export function holdAgentNoticeForFocus(
  request: NotificationDispatchRequest,
  now: number = Date.now()
): boolean {
  const needsInput =
    isAgentNeedsInputAlert(request.source, request.agentState) ||
    request.agentState === 'waiting' ||
    request.agentState === 'blocked' ||
    request.agentPendingPrompt !== undefined
  // A notice Settings turn off would never show; holding it would only add noise to the break.
  const settings =
    useAppStore.getState().settings?.notifications ?? getDefaultNotificationSettings()
  if (!isNotificationSourceEnabled(settings, request.source, request.agentState)) {
    return false
  }
  const state = useFocus.getState()
  if (!focusHoldsNotice(state.session, now, { source: request.source, needsInput })) {
    return false
  }
  // One line per agent: its newest news replaces the older one.
  const id = request.paneKey ?? request.notificationId ?? request.attentionKey ?? `notice-${now}`
  state.hold({
    id,
    at: now,
    title: request.terminalTitle || request.worktreeLabel || request.repoLabel || 'Agent',
    kind: heldKind(request),
    ...(request.worktreeId ? { worktreeId: request.worktreeId } : {}),
    ...(request.paneKey ? { paneKey: request.paneKey } : {})
  })
  return true
}
