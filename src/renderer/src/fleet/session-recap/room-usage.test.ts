import { describe, expect, it } from 'vitest'
import type { WorktreeMemory } from '../../../../shared/diagnostics/process-stats-types'
import { sumRoomUsage } from './room-usage'

const LEAF_A = '11111111-1111-4111-8111-111111111111'
const LEAF_B = '22222222-2222-4222-8222-222222222222'

function worktree(partial: Partial<WorktreeMemory>): WorktreeMemory {
  return {
    worktreeId: 'w1',
    worktreeName: 'main',
    repoId: 'r1',
    repoName: 'repo',
    cpu: 0,
    memory: 0,
    sessions: [],
    chats: [],
    history: [],
    ...partial
  }
}

describe('sumRoomUsage', () => {
  it('adds the room terminals and the chat agent, and nothing else', () => {
    const snapshot = {
      worktrees: [
        worktree({
          sessions: [
            { sessionId: 'p1', paneKey: `term-1:${LEAF_A}`, pid: 1, cpu: 5, memory: 100 },
            { sessionId: 'p2', paneKey: `term-2:${LEAF_B}`, pid: 2, cpu: 7, memory: 900 },
            { sessionId: 'p3', paneKey: null, pid: 3, cpu: 1, memory: 50 }
          ],
          chats: [
            { agentSessionId: 's1', agent: 'claude', name: null, cpu: 2, memory: 400 },
            { agentSessionId: 's2', agent: 'claude', name: null, cpu: 9, memory: 999 }
          ]
        }),
        worktree({
          worktreeId: 'w2',
          sessions: [{ sessionId: 'p4', paneKey: `term-1:${LEAF_A}`, pid: 4, cpu: 1, memory: 1 }]
        })
      ]
    }
    expect(sumRoomUsage(snapshot, 'w1', new Set(['term-1']), new Set(['s1']))).toEqual({
      memory: 500,
      cpu: 7,
      counted: 2
    })
  })

  it('counts nothing for a workspace the snapshot does not have', () => {
    expect(sumRoomUsage({ worktrees: [] }, 'w1', new Set(['a']), new Set())).toEqual({
      memory: 0,
      cpu: 0,
      counted: 0
    })
  })
})
