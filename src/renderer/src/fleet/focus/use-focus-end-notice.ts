// Forca fork: asks main for a system notice when the focus time ends (fleet/plans/focus-tools.md).
// Main shows it only when no Forca window is in front, once per session.
import { useEffect } from 'react'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import {
  FOCUS_NOTICE_LATE_MS,
  type FocusEndedNotice
} from '../../../../shared/fleet/focus/focus-notice'
import { focusEndsAt, type FocusSession } from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { moodName } from './focus-look'

export function focusEndedNotice(session: FocusSession, heldCount: number): FocusEndedNotice {
  const parts = [
    translate('fleet.focus.noticeDone', '{{minutes}} minutes of {{mood}} done.', {
      minutes: session.minutes,
      mood: moodName(session.mood)
    }),
    translate('fleet.focus.noticeBreak', 'Take a {{minutes}} minute break.', {
      minutes: session.breakMinutes
    })
  ]
  if (heldCount > 0) {
    parts.push(
      translate('fleet.focus.noticeHeld', 'Agent updates waiting: {{number}}', {
        number: heldCount
      })
    )
  }
  return {
    key: `${session.id}:break`,
    title: session.task
      ? translate('fleet.focus.noticeTitleTask', 'Focus time is up: {{task}}', {
          task: session.task
        })
      : translate('fleet.focus.noticeTitle', 'Focus time is up'),
    body: parts.join(' ')
  }
}

function sendFocusEndedNotice(session: FocusSession): void {
  if (useAppStore.getState().settings?.notifications?.enabled === false) {
    return
  }
  const heldCount = Object.keys(useFocus.getState().held).length
  void window.api.fleet?.focus.notifyEnded(focusEndedNotice(session, heldCount))
}

/** One timer per session, set for the moment its focus time ends. */
export function useFocusEndNotice(): void {
  const session = useFocus((state) => state.session)
  useEffect(() => {
    if (!session) {
      return
    }
    const wait = focusEndsAt(session) - Date.now()
    if (wait < -FOCUS_NOTICE_LATE_MS) {
      return
    }
    const timer = setTimeout(() => sendFocusEndedNotice(session), Math.max(0, wait))
    return () => clearTimeout(timer)
  }, [session])
}
