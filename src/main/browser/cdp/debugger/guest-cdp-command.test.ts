import type { WebContents } from 'electron'
import { expect, it } from 'vitest'
import { registerAgentInputSuspension } from '../input/agent-input-injection'
import { sendGuestCdpCommand } from './guest-cdp-command'

it('delivers CDP pointer commands when a tool-key policy cannot acknowledge, but refuses keyboard input', async () => {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the command path reads only these members.
  const guest = {
    id: 3,
    isDestroyed: () => false,
    isCrashed: () => false,
    setIgnoreMenuShortcuts: () => {},
    isOffscreen: () => false,
    debugger: { sendCommand: async () => ({ ok: true }) }
  } as unknown as WebContents
  const unavailable = new Error('key policy unavailable')
  const dispose = registerAgentInputSuspension(guest, async () => {
    throw unavailable
  })
  try {
    await expect(
      sendGuestCdpCommand(guest, 'Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: 20,
        y: 30
      })
    ).resolves.toEqual({ ok: true })
    await expect(
      sendGuestCdpCommand(guest, 'Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'g'
      })
    ).rejects.toBe(unavailable)
  } finally {
    dispose()
  }
})

it('asks the page to handle a mouse move at once, after the move is sent', async () => {
  const order: string[] = []
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the command path reads only these members.
  const guest = {
    id: 4,
    isDestroyed: () => false,
    isCrashed: () => false,
    setIgnoreMenuShortcuts: () => {},
    isOffscreen: () => false,
    sendInputEvent: (event: { type: string; x: number; y: number }) => {
      order.push(`nudge ${event.type} ${event.x},${event.y}`)
    },
    debugger: {
      sendCommand: async (method: string) => {
        order.push(method)
        return {}
      }
    }
  } as unknown as WebContents
  await sendGuestCdpCommand(guest, 'Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 2 })
  await sendGuestCdpCommand(guest, 'Input.dispatchMouseEvent', { type: 'mousePressed', x: 1, y: 2 })
  expect(order.filter((step) => step !== 'Emulation.setFocusEmulationEnabled')).toEqual([
    'Input.dispatchMouseEvent',
    'nudge mouseEnter 1,2',
    'Input.dispatchMouseEvent'
  ])
})
