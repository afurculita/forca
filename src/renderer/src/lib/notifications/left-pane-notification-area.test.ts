import { describe, expect, it } from 'vitest'
import { resolveLeftPaneNotificationArea } from './left-pane-notification-area'

describe('resolveLeftPaneNotificationArea', () => {
  it('covers the open sidebar right of the rail', () => {
    expect(
      resolveLeftPaneNotificationArea({ sidebarOpen: true, sidebarWidth: 300, railWidth: 40 })
    ).toEqual({
      left: '40px',
      width: 'max(var(--workspace-sidebar-live-width, 300px), 20rem)'
    })
  })

  it('keeps the default column at the left edge when the sidebar is closed', () => {
    expect(
      resolveLeftPaneNotificationArea({ sidebarOpen: false, sidebarWidth: 300, railWidth: 0 })
    ).toEqual({ left: '0px', width: 'min(28rem, 100vw)' })
  })
})
