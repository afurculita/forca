// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import {
  FLEET_SPACE_SWIPE_ATTR,
  FLEET_SPACE_SWIPE_CHANNELS
} from '../../shared/fleet/spaces/space-swipe'

const send = vi.fn()
vi.mock('electron', () => ({ ipcRenderer: { send: (...args: unknown[]) => send(...args) } }))

describe('noteFleetSpaceSwipe', () => {
  it('tells main once per gesture whether it began over the spaces sidebar', async () => {
    const { noteFleetSpaceSwipe } = await import('./space-swipe-wheel')
    const sidebar = document.createElement('div')
    sidebar.setAttribute(FLEET_SPACE_SWIPE_ATTR, '')
    const row = document.createElement('button')
    sidebar.append(row)
    const page = document.createElement('main')

    noteFleetSpaceSwipe(1, [row, sidebar, document.body])
    noteFleetSpaceSwipe(1, [page, document.body])
    noteFleetSpaceSwipe(2, [page, document.body])

    expect(send.mock.calls).toEqual([
      [FLEET_SPACE_SWIPE_CHANNELS.over, { gestureId: 1, over: true }],
      [FLEET_SPACE_SWIPE_CHANNELS.over, { gestureId: 2, over: false }]
    ])
  })
})
