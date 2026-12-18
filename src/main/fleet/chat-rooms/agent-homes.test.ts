import { afterEach, describe, expect, it, vi } from 'vitest'

const active = vi.hoisted(() => ({ method: undefined as string | undefined, owner: undefined }))
vi.mock('../../runtime/rpc/callers/active-call', () => ({
  getActiveRpcFleetOwner: () => active
}))

import { fleetAgentHomeGroup, fleetPageOwner, inAgentRoom, setFleetAgentHomes } from './agent-homes'

afterEach(() => {
  setFleetAgentHomes({})
  active.method = undefined
  active.owner = undefined
})

describe("an agent's terminal is made in its chat's room", () => {
  it('finds the pane by the chat session first, then by the terminal', () => {
    setFleetAgentHomes({ wt: { 'session:s1': 'R', 'tab:t1': 'T' } })
    expect(fleetAgentHomeGroup('wt', { ownerAgentSessionId: 's1', ownerTabId: 't1' })).toBe('R')
    expect(fleetAgentHomeGroup('wt', { ownerTabId: 't1' })).toBe('T')
    expect(fleetAgentHomeGroup('other', { ownerAgentSessionId: 's1' })).toBeNull()
    expect(fleetAgentHomeGroup('wt', null)).toBeNull()
  })

  it('places a terminal.create from a chat in the room, in the background', () => {
    setFleetAgentHomes({ wt: { 'session:s1': 'R' } })
    Object.assign(active, { method: 'terminal.create', owner: { ownerAgentSessionId: 's1' } })
    expect(inAgentRoom(null, 'wt', { callerPaneKey: 'x', presentation: 'focused' })).toEqual({
      callerPaneKey: 'x',
      presentation: 'background',
      focus: false,
      activate: false,
      targetGroupId: 'R',
      fleetOwner: { ownerAgentSessionId: 's1' }
    })
  })

  it('keeps upstream placement for any other create', () => {
    setFleetAgentHomes({ wt: { 'session:s1': 'R' } })
    expect(inAgentRoom(null, 'wt', { title: 'mine' })).toEqual({ title: 'mine' })
    Object.assign(active, { method: 'terminal.split', owner: { ownerAgentSessionId: 's1' } })
    expect(inAgentRoom(null, 'wt', { title: 'mine' })).toEqual({ title: 'mine' })
  })

  it("names the page's chat only for browser.tabCreate", () => {
    Object.assign(active, { method: 'browser.tabCreate', owner: { ownerAgentSessionId: 's1' } })
    expect(fleetPageOwner()).toEqual({ fleetOwner: { ownerAgentSessionId: 's1' } })
    active.method = 'browser.goto'
    expect(fleetPageOwner()).toEqual({})
  })
})
