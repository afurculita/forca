import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ ipcMain: { handle: vi.fn() } }))

const caller = vi.hoisted(() => ({ agent: true }))
vi.mock('../../runtime/rpc/callers/active-call', () => ({ getActiveRpcCaller: () => caller }))
vi.mock('../../runtime/rpc/callers/rpc-caller-identity', () => ({
  isAgentRpcCaller: (value: { agent: boolean }) => value.agent
}))

import { assertFleetAgentMayDrive, isAgentWheelHeld, setAgentWheelHeld } from './agent-wheel-hold'

describe('agent wheel hold', () => {
  it('stops an agent on a page the person holds, and lets it back after', () => {
    caller.agent = true
    setAgentWheelHeld('page-1', true)
    expect(isAgentWheelHeld('page-1')).toBe(true)
    expect(() => assertFleetAgentMayDrive('page-1')).toThrow(/took over this browser page/)
    expect(() => assertFleetAgentMayDrive('page-2')).not.toThrow()
    setAgentWheelHeld('page-1', false)
    expect(() => assertFleetAgentMayDrive('page-1')).not.toThrow()
  })

  it('never stops the person', () => {
    caller.agent = false
    setAgentWheelHeld('page-3', true)
    expect(() => assertFleetAgentMayDrive('page-3')).not.toThrow()
    setAgentWheelHeld('page-3', false)
  })
})
