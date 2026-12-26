import { describe, expect, it } from 'vitest'
import type { NewTabAgentMenuModel } from '@/lib/agent-session/launch/new-tab/new-tab-agent-menu-model'
import type { NewTabAgentMenuRow } from '../../../../shared/agent-launch/picker/agent-launch-picker-rows'
import { startBoxAgents, startBoxCurrentAgent } from './start-box-agents'

function settled(
  rows: NewTabAgentMenuRow[],
  defaultTuiAgent?: 'claude' | 'codex' | 'blank' | null
): NewTabAgentMenuModel {
  return {
    state: 'settled',
    rows,
    detection: {} as Extract<NewTabAgentMenuModel, { state: 'settled' }>['detection'],
    defaultTuiAgent
  }
}

describe('start box agent chip', () => {
  it('lists each ready agent once, in the menu order, and skips install offers', () => {
    const model = settled([
      { kind: 'chat', agent: 'claude' },
      { kind: 'cli', agent: 'claude' },
      { kind: 'terminal', agent: 'codex' },
      { kind: 'chat', agent: 'gemini', setup: true },
      { kind: 'chat-unavailable', agent: 'opencode', reason: 'windows' }
    ])
    expect(startBoxAgents(model).map((entry) => entry.agent)).toEqual(['claude', 'codex'])
  })

  it('shows the saved default when it is here, else the first agent', () => {
    const rows: NewTabAgentMenuRow[] = [
      { kind: 'cli', agent: 'claude' },
      { kind: 'cli', agent: 'codex' }
    ]
    const withCodex = settled(rows, 'codex')
    expect(startBoxCurrentAgent(withCodex, startBoxAgents(withCodex))?.agent).toBe('codex')
    const blank = settled(rows, 'blank')
    expect(startBoxCurrentAgent(blank, startBoxAgents(blank))?.agent).toBe('claude')
  })

  it('offers nothing while the agents load', () => {
    const loading: NewTabAgentMenuModel = { state: 'loading', placeholderCount: 2 }
    expect(startBoxAgents(loading)).toEqual([])
    expect(startBoxCurrentAgent(loading, [])).toBeNull()
  })
})
