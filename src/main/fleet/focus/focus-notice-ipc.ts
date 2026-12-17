// Forca fork: shows the "focus time is up" notice (fleet/plans/focus-tools.md). Only when no Forca
// window is in front, and once per session however many windows ask.
import { BrowserWindow, Notification, app, ipcMain } from 'electron'
import { retainNotificationUntilRelease } from '../../ipc/notifications/native-notification-lifecycle'
import { showDesktopNotification } from '../../notifications/desktop-notification'
import {
  FLEET_FOCUS_CHANNELS,
  parseFocusEndedNotice
} from '../../../shared/fleet/focus/focus-notice'

const MAX_KEYS = 50
const shownKeys = new Set<string>()

function remember(key: string): void {
  shownKeys.add(key)
  if (shownKeys.size > MAX_KEYS) {
    const oldest = shownKeys.values().next().value
    if (oldest !== undefined) {
      shownKeys.delete(oldest)
    }
  }
}

function bringToFront(window: BrowserWindow | null): void {
  if (!window || window.isDestroyed()) {
    return
  }
  if (window.isMinimized()) {
    window.restore()
  }
  window.show()
  window.focus()
  app.focus({ steal: true })
}

export function registerFocusNoticeIpc(): void {
  ipcMain.handle(FLEET_FOCUS_CHANNELS.notifyEnded, (event, raw: unknown): boolean => {
    const notice = parseFocusEndedNotice(raw)
    if (!notice || shownKeys.has(notice.key)) {
      return false
    }
    // Someone looking at Forca sees the break card; a notice would only repeat it.
    if (BrowserWindow.getFocusedWindow() !== null || !Notification.isSupported()) {
      return false
    }
    remember(notice.key)
    const window = BrowserWindow.fromWebContents(event.sender)
    const notification = new Notification({ title: notice.title, body: notice.body })
    const click = (): void => {
      release()
      bringToFront(window)
    }
    // Retained so the click listener outlives garbage collection until the banner leaves.
    const release = retainNotificationUntilRelease(notification, () => {
      notification.removeListener('click', click)
    })
    notification.once('click', click)
    void showDesktopNotification(notification)
    return true
  })
}
