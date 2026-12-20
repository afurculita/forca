import { describe, expect, it } from 'vitest'
import type { ActiveOption } from '@/components/tab-bar/create-entry/tab-create-entry-active-option'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import { isAskAgentOption, withAskAgentRows } from './ask-agent-rows'

function entry(agent: TuiAgent, label: string): AgentPickerEntry {
  return {
    agent,
    label,
    rows: [{ kind: 'chat', agent }],
    surfaces: ['chat'],
    defaultSurface: 'chat',
    terminal: { options: {} },
    structured: { options: {} },
    catalog: { origin: 'unknown' }
  }
}

const ENTRIES = [
  entry('claude', 'Claude'),
  entry('codex', 'Codex'),
  entry('opencode', 'OpenCode'),
  entry('gemini', 'Gemini')
]

const TAB_ROW: ActiveOption = {
  kind: 'menu',
  option: { id: 'new-terminal', kind: 'new-terminal', label: 'New Terminal', keywords: [] }
}

function askRows(rows: ActiveOption[]): ActiveOption[] {
  return rows.filter((row) => row.kind === 'agent' && isAskAgentOption(row.option))
}

describe('withAskAgentRows', () => {
  it('leaves the list alone for an empty query', () => {
    expect(withAskAgentRows([TAB_ROW], ENTRIES, '   ', false, undefined)).toEqual([TAB_ROW])
  })

  it('leaves the list alone when no agents are offered', () => {
    expect(withAskAgentRows([TAB_ROW], undefined, 'fix the bug', false, 'search')).toEqual([
      TAB_ROW
    ])
  })

  it('puts Ask rows first for a sentence that would otherwise be a web search', () => {
    const rows = withAskAgentRows([TAB_ROW], ENTRIES, ' fix the cookie path ', false, 'search')
    expect(rows.at(-1)).toBe(TAB_ROW)
    const asks = askRows(rows)
    expect(rows.slice(0, asks.length)).toEqual(asks)
    expect(asks.map((row) => row.kind === 'agent' && row.option.agent)).toEqual([
      'claude',
      'codex',
      'opencode'
    ])
  })

  it('launches each Ask row with the typed text as the first prompt', () => {
    const [first] = askRows(withAskAgentRows([], ENTRIES, 'fix the cookie path', false, 'search'))
    expect(first?.kind === 'agent' && first.option.setup?.prompt).toBe('fix the cookie path')
    // The row keeps its › launch panel; that panel opens with the typed text (FOR-469).
    expect(first?.kind === 'agent' && first.option.pickerEntry?.agent).toBe('claude')
  })

  it('keeps files, tabs and URLs first for a single word', () => {
    const rows = withAskAgentRows([TAB_ROW], ENTRIES, 'session', false, 'new-file')
    expect(rows[0]).toBe(TAB_ROW)
    expect(askRows(rows)).toHaveLength(3)
  })

  it('keeps a sentence that names a file or URL behind that match', () => {
    const rows = withAskAgentRows([TAB_ROW], ENTRIES, 'my notes.md', false, 'new-file')
    expect(rows[0]).toBe(TAB_ROW)
  })

  it('adds no Ask rows when the query already lists an agent by name', () => {
    const agentRow: ActiveOption = {
      kind: 'agent',
      option: { agent: 'codex', aliases: ['codex'], label: 'Codex' }
    }
    expect(withAskAgentRows([agentRow], ENTRIES, 'codex', false, undefined)).toEqual([agentRow])
  })
})

describe('withAskAgentRows with a model picked for the next send', () => {
  it('launches that agent on the picked model and leaves the others alone', () => {
    const rows = askRows(
      withAskAgentRows([], ENTRIES, 'fix the flaky test', false, undefined, {
        agent: 'claude',
        model: 'fable'
      })
    )
    const claude = rows.find((row) => row.kind === 'agent' && row.option.agent === 'claude')
    const codex = rows.find((row) => row.kind === 'agent' && row.option.agent === 'codex')
    expect(claude?.kind === 'agent' && claude.option.setup?.choices).toEqual({ model: 'fable' })
    expect(claude?.kind === 'agent' && claude.option.setup?.prompt).toBe('fix the flaky test')
    expect(claude?.kind === 'agent' && claude.option.preset).toEqual({ model: 'fable' })
    expect(codex?.kind === 'agent' && codex.option.setup?.choices).toEqual({})
  })
})
