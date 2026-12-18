import { beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.fn()
vi.mock('../../window/app-window-registry', () => ({
  mainWindowWebContents: () => ({ isDestroyed: () => false, send })
}))
vi.mock('../../startup/main-window/main-window-menu-overlays', () => ({
  sendOpenWorktreePalette: vi.fn()
}))

import { forcaTrayMenu } from './forca-tray-menu'
import { setTrayDigest } from './tray-digest-store'
import { readTrayDigest } from '../../../shared/fleet/tray/tray-digest'
import type { TrayMenuItem } from '../../tray/mac-menu-bar-tray'

const upstream: TrayMenuItem[] = [
  { label: 'Orca DEV (forca @ main)', enabled: false },
  { type: 'separator' },
  { id: 'open', label: 'Open Orca' },
  { type: 'separator' },
  { id: 'settings', label: 'Settings' },
  { id: 'quit', label: 'Quit' }
]

function labels(items: TrayMenuItem[]): (string | undefined)[] {
  return items.map((item) => (item.type === 'separator' ? '---' : item.label))
}

describe('forcaTrayMenu', () => {
  const onOpen = vi.fn()
  beforeEach(() => {
    send.mockClear()
    onOpen.mockClear()
    setTrayDigest(readTrayDigest(null))
  })

  it('replaces the dev header and adds quick actions after Open', () => {
    const menu = forcaTrayMenu(upstream, {
      isDevInstance: true,
      devInstanceLabel: 'forca @ main',
      onOpen
    })
    expect(labels(menu)).toEqual([
      'Forca Dev · forca @ main',
      'All quiet',
      '---',
      'Open Orca',
      'New Chat',
      'Go to…',
      'Tasks',
      '---',
      'Settings',
      'Quit'
    ])
  })

  it('lists chats that need you and opens the picked one', () => {
    setTrayDigest(
      readTrayDigest({
        chats: [
          { key: 'tab-1:0', title: 'Fix the checkout bug', place: 'forca', state: 'waiting' }
        ],
        more: 2,
        working: 3
      })
    )
    const menu = forcaTrayMenu(upstream, { isDevInstance: false, devInstanceLabel: null, onOpen })
    expect(labels(menu).slice(0, 4)).toEqual([
      'Needs you',
      'Fix the checkout bug',
      '2 more…',
      'Agents working: 3'
    ])
    const chat = menu.find((item) => item.id === 'forca-chat-0')
    expect(chat?.sublabel).toBe('Waiting for you · forca')
    chat?.click?.()
    expect(onOpen).toHaveBeenCalled()
    expect(send).toHaveBeenCalledWith('fleet:tray:command', { kind: 'chat', key: 'tab-1:0' })
  })
})

describe('readTrayDigest', () => {
  it('drops bad rows, trims text and caps the list', () => {
    const chats = Array.from({ length: 7 }, (_, index) => ({
      key: `k${index}`,
      title: `  chat\n${index} `,
      place: 'p',
      state: 'done'
    }))
    const digest = readTrayDigest({
      chats: [...chats, { key: 'bad', title: 'x', state: 'working' }],
      working: -4
    })
    expect(digest.chats).toHaveLength(5)
    expect(digest.chats[0].title).toBe('chat 0')
    expect(digest.more).toBe(2)
    expect(digest.working).toBe(0)
  })
})
