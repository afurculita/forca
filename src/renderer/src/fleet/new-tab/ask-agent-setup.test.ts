import { describe, expect, it } from 'vitest'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TabAgentLaunchOption } from '@/components/tab-bar/create-entry/tab-agent-launch-options'
import { setupAgentOption } from './ask-agent-setup'

const option = { agent: 'claude', label: 'Claude' } as TabAgentLaunchOption

describe('setupAgentOption', () => {
  it('is the agent row itself, or the agent behind a command box "Ask" row', () => {
    const agentRow: ActiveOption = { kind: 'agent', option }
    expect(setupAgentOption(agentRow)).toBe(agentRow)
    const askRow: ActiveOption = {
      kind: 'forca',
      option: { id: 'forca-ask:claude', row: { kind: 'ask', option } }
    }
    expect(setupAgentOption(askRow)).toEqual({ kind: 'agent', option })
  })

  it('is null for rows that start no agent', () => {
    const run: ActiveOption = {
      kind: 'forca',
      option: { id: 'forca-box:go', row: { kind: 'go', url: 'forca://tasks', valid: true } }
    }
    expect(setupAgentOption(run)).toBeNull()
  })
})
