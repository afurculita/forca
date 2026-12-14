import { describe, expect, it } from 'vitest'
import { buildSpacePeek, type PeekChat } from './space-peek-model'

function chat(
  paneKey: string,
  state: PeekChat['state'],
  worktreeId: string,
  startedAt: number,
  doneAt: number | null = null
): PeekChat {
  return { paneKey, state, worktreeId, startedAt, doneAt }
}

describe('buildSpacePeek', () => {
  it('sorts chats into working, needs you and recently finished', () => {
    const peek = buildSpacePeek({
      chats: [
        chat('a', 'working', 'w1', 10),
        chat('b', 'waiting', 'w1', 20),
        chat('c', 'working', 'w2', 30),
        chat('d', 'blocked', 'w2', 5),
        chat('e', 'done', 'w1', 1, 100),
        chat('f', 'done', 'w1', 2, 400),
        chat('g', 'done', 'w2', 3, 300),
        chat('h', 'done', 'w2', 4, 200),
        chat('i', 'idle', 'w2', 6)
      ],
      workspaces: [],
      tabs: () => 0,
      asleep: () => 0
    })
    expect(peek.working.map((row) => row.paneKey)).toEqual(['c', 'a'])
    expect(peek.waiting.map((row) => row.paneKey)).toEqual(['b', 'd'])
    // The last three to finish, most recent first.
    expect(peek.finished.map((row) => row.paneKey)).toEqual(['f', 'g', 'h'])
  })

  it('gives each workspace its most urgent state and its tab count, in the order given', () => {
    const peek = buildSpacePeek({
      chats: [
        chat('a', 'working', 'w1', 1),
        chat('b', 'waiting', 'w1', 2),
        chat('c', 'working', 'w2', 3),
        chat('d', 'done', 'w3', 4, 5)
      ],
      workspaces: [
        { id: 'w4', displayName: 'quiet' },
        { id: 'w1', displayName: 'main' },
        { id: 'w2', displayName: 'feature' },
        { id: 'w3', displayName: 'old' }
      ],
      tabs: (id) => (id === 'w1' ? 3 : 0),
      asleep: (id) => (id === 'w2' ? 1 : 0)
    })
    expect(peek.workspaces).toEqual([
      { id: 'w4', name: 'quiet', state: null, tabs: 0, asleep: 0 },
      { id: 'w1', name: 'main', state: 'waiting', tabs: 3, asleep: 0 },
      { id: 'w2', name: 'feature', state: 'working', tabs: 0, asleep: 1 },
      { id: 'w3', name: 'old', state: 'done', tabs: 0, asleep: 0 }
    ])
  })
})
