import { afterEach, describe, expect, it } from 'vitest'
import type { FleetTabOwnerEvent } from '../../../shared/fleet/chat-rooms/tab-owner-ids'
import { noteFleetRpcTabOwner, setFleetTabOwnerSink } from './tab-owner-notify'

function collect(): FleetTabOwnerEvent[] {
  const events: FleetTabOwnerEvent[] = []
  setFleetTabOwnerSink((event) => events.push(event))
  return events
}

afterEach(() => setFleetTabOwnerSink(null))

describe('noteFleetRpcTabOwner', () => {
  it('names the chat that opened a file', () => {
    const events = collect()
    noteFleetRpcTabOwner(
      'files.open',
      { worktree: 'wt1', relativePath: 'src/a.ts', kind: 'text', opened: true },
      { worktree: 'id:wt1', relativePath: 'src/a.ts', ownerAgentSessionId: 's1' }
    )
    expect(events).toEqual([
      {
        ownerAgentSessionId: 's1',
        worktreeId: 'wt1',
        relativePath: 'src/a.ts',
        at: expect.any(Number)
      }
    ])
  })

  it('names the chat that opened a terminal, but not a reattached one', () => {
    const events = collect()
    noteFleetRpcTabOwner(
      'terminal.create',
      { terminal: { worktreeId: 'wt1', tabId: 't9' } },
      { ownerTabId: 'chat-term' }
    )
    noteFleetRpcTabOwner(
      'terminal.create',
      { terminal: { worktreeId: 'wt1', tabId: 't10', isReattach: true } },
      { ownerTabId: 'chat-term' }
    )
    expect(events).toEqual([
      { ownerTabId: 'chat-term', worktreeId: 'wt1', terminalTabId: 't9', at: expect.any(Number) }
    ])
  })

  it('says nothing outside a chat, for files not opened, and for other methods', () => {
    const events = collect()
    noteFleetRpcTabOwner('files.open', { worktree: 'wt1', relativePath: 'a', opened: true }, {})
    noteFleetRpcTabOwner(
      'files.open',
      { worktree: 'wt1', relativePath: 'a', opened: false },
      { ownerTabId: 'x' }
    )
    noteFleetRpcTabOwner('files.read', { worktree: 'wt1', relativePath: 'a' }, { ownerTabId: 'x' })
    expect(events).toEqual([])
  })
})
