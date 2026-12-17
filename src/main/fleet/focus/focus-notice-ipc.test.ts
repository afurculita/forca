import { beforeEach, describe, expect, it, vi } from 'vitest'

const electron = vi.hoisted(() => {
  const handlers = new Map<string, (event: unknown, raw: unknown) => boolean>()
  const shown: { title: string; body: string }[] = []
  let focused: object | null = null
  class FakeNotification {
    title: string
    body: string
    constructor(options: { title: string; body: string }) {
      this.title = options.title
      this.body = options.body
    }
    static isSupported(): boolean {
      return true
    }
    once(): void {}
    removeListener(): void {}
  }
  return {
    handlers,
    shown,
    setFocused: (value: object | null) => {
      focused = value
    },
    module: {
      ipcMain: {
        handle: (channel: string, fn: (event: unknown, raw: unknown) => boolean) =>
          handlers.set(channel, fn)
      },
      BrowserWindow: { getFocusedWindow: () => focused, fromWebContents: () => null },
      Notification: FakeNotification,
      app: { focus: () => {} }
    }
  }
})

vi.mock('electron', () => electron.module)
vi.mock('../../notifications/desktop-notification', () => ({
  showDesktopNotification: (notification: { title: string; body: string }) => {
    electron.shown.push({ title: notification.title, body: notification.body })
    return true
  }
}))
vi.mock('../../ipc/notifications/native-notification-lifecycle', () => ({
  retainNotificationUntilRelease: () => () => {}
}))

import { FLEET_FOCUS_CHANNELS } from '../../../shared/fleet/focus/focus-notice'
import { registerFocusNoticeIpc } from './focus-notice-ipc'

function ask(raw: unknown): boolean {
  const handler = electron.handlers.get(FLEET_FOCUS_CHANNELS.notifyEnded)
  if (!handler) {
    throw new Error('handler not registered')
  }
  return handler({ sender: {} }, raw)
}

describe('focus ended notice', () => {
  beforeEach(() => {
    electron.handlers.clear()
    electron.shown.length = 0
    electron.setFocused(null)
    registerFocusNoticeIpc()
  })

  it('shows it once per session, however many windows ask', () => {
    const notice = { key: 's1:break', title: 'Focus time is up', body: 'Take a 5 minute break.' }
    expect(ask(notice)).toBe(true)
    expect(ask(notice)).toBe(false)
    expect(electron.shown).toEqual([{ title: 'Focus time is up', body: 'Take a 5 minute break.' }])
  })

  it('stays quiet while a Forca window is in front', () => {
    electron.setFocused({})
    expect(ask({ key: 's2:break', title: 'T', body: 'B' })).toBe(false)
    expect(electron.shown).toEqual([])
  })

  it('ignores a request that is not a notice', () => {
    expect(ask({ key: 3 })).toBe(false)
    expect(ask(null)).toBe(false)
  })
})
