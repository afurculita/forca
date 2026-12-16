import { describe, expect, it } from 'vitest'
import { LEFT_OPEN_AFTER_MS, leftOpenAge, leftOpenTabs } from './left-open'

const HOUR = 3_600_000
const now = 100 * HOUR
const tab = (tabId: string, hoursAgo: number, extra: Partial<Record<string, boolean>> = {}) => ({
  worktreeId: 'w',
  tabId,
  lastSeen: now - hoursAgo * HOUR,
  shown: false,
  chat: false,
  kept: false,
  ...extra
})

describe('leftOpenTabs', () => {
  it('lists tabs not looked at for 4 hours, oldest first', () => {
    const list = leftOpenTabs([tab('fresh', 1), tab('old', 30), tab('older', 50)], now)
    expect(list.map((entry) => entry.tabId)).toEqual(['older', 'old'])
    expect(LEFT_OPEN_AFTER_MS).toBe(4 * HOUR)
  })

  it('leaves out tabs on screen, chats, and tabs you chose to keep', () => {
    const list = leftOpenTabs(
      [
        tab('shown', 9, { shown: true }),
        tab('chat', 9, { chat: true }),
        tab('kept', 9, { kept: true })
      ],
      now
    )
    expect(list).toEqual([])
  })
})

describe('leftOpenAge', () => {
  it('shows hours, then days', () => {
    expect(leftOpenAge(now - 5 * HOUR, now)).toBe('5h')
    expect(leftOpenAge(now - 72 * HOUR, now)).toBe('3d')
  })
})
