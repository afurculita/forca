import { describe, expect, it } from 'vitest'
import type { AgentPickerDraft } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  addRecentSetup,
  parseRecentSetups,
  recentSetupFromDraft,
  recentSetupParts,
  type RecentSetup
} from './recent-setups-model'
import { rowForRecentSetup } from './StartBoxRecentSetups'

const opusHigh: RecentSetup = {
  agent: 'claude',
  surface: 'chat',
  choices: { model: 'opus', options: { effort: 'high' } }
}

function draft(overrides: Partial<AgentPickerDraft>): AgentPickerDraft {
  return { agent: 'claude', surface: 'chat', choices: {}, ...overrides }
}

describe('recent agent setups', () => {
  it('keeps a launch only when it chose something beyond the agent', () => {
    expect(recentSetupFromDraft(draft({}))).toBeNull()
    expect(recentSetupFromDraft(draft({ arguments: '  ' }))).toBeNull()
    expect(
      recentSetupFromDraft(
        draft({ choices: { model: 'opus', options: { effort: 'high' } }, prompt: 'fix the bug' })
      )
    ).toEqual(opusHigh)
  })

  it('keeps newest first, drops repeats and holds three', () => {
    const sonnet: RecentSetup = { ...opusHigh, choices: { model: 'sonnet' } }
    const codex: RecentSetup = { agent: 'codex', surface: 'terminal', choices: { model: 'o3' } }
    const haiku: RecentSetup = { ...opusHigh, choices: { model: 'haiku' } }
    let list = addRecentSetup([], opusHigh)
    list = addRecentSetup(list, sonnet)
    list = addRecentSetup(list, {
      ...opusHigh,
      choices: { options: { effort: 'high' }, model: 'opus' }
    })
    expect(list).toHaveLength(2)
    expect(list[0]!.choices.model).toBe('opus')
    list = addRecentSetup(addRecentSetup(list, codex), haiku)
    expect(list.map((entry) => entry.choices.model)).toEqual(['haiku', 'o3', 'opus'])
  })

  it('names the choices after the agent', () => {
    expect(recentSetupParts(opusHigh)).toEqual(['opus', 'high effort'])
  })

  it('reads saved setups and skips broken ones', () => {
    expect(parseRecentSetups(null)).toEqual([])
    expect(parseRecentSetups('not json')).toEqual([])
    const raw = JSON.stringify([
      opusHigh,
      { agent: 'nope', surface: 'chat', choices: { model: 'x' } },
      { agent: 'codex', surface: 'side', choices: { model: 'x' } },
      { agent: 'codex', surface: 'terminal', choices: { permissionMode: 'bogus' } }
    ])
    expect(parseRecentSetups(raw)).toEqual([opusHigh])
  })

  it('starts a chat setup from the chat row and a terminal setup from a terminal row', () => {
    const rows = [
      { kind: 'chat', agent: 'claude' },
      { kind: 'cli', agent: 'claude' },
      { kind: 'chat', agent: 'codex', setup: true }
    ] as const
    expect(rowForRecentSetup(rows, opusHigh)).toEqual(rows[0])
    expect(rowForRecentSetup(rows, { ...opusHigh, surface: 'terminal' })).toEqual(rows[1])
    // A chat that would install the agent first is not a ready row.
    expect(rowForRecentSetup(rows, { ...opusHigh, agent: 'codex' })).toBeNull()
  })
})
