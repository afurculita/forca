import { describe, expect, it } from 'vitest'
import { newTabIn } from './runtime-terminal-spawn-placement'

describe('newTabIn', () => {
  it('names a shown tab with its title', () => {
    expect(newTabIn({ title: 'db shell' })).toEqual({
      placement: { kind: 'new-tab', row: { customTitle: 'db shell' } }
    })
  })

  it('keeps live titles for a plain background tab', () => {
    expect(newTabIn({ title: 'worker', presentation: 'background' })).toEqual({
      placement: { kind: 'new-tab' }
    })
  })

  // FOR-454: an agent's terminal is made in its chat's room in the background, with its --title.
  it("keeps an agent's title when its terminal goes to its chat's room", () => {
    expect(
      newTabIn({
        title: 'unit tests',
        presentation: 'background',
        targetGroupId: 'group-room',
        fleetOwner: { ownerAgentSessionId: 'chat-1' }
      })
    ).toEqual({
      placement: { kind: 'new-tab', row: { customTitle: 'unit tests' } },
      groupId: 'group-room'
    })
  })
})
