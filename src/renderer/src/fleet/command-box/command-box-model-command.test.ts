import { describe, expect, it } from 'vitest'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  commandBoxModelRows,
  isCommandBoxSession,
  noteCommandBoxSession,
  modelCommandQuery,
  withForcaModelRow
} from './command-box-model-command'
import { commandBoxModelChoices } from './command-box-model-pick'

const CLAUDE: AgentPickerEntry = {
  agent: 'claude',
  label: 'Claude',
  rows: [{ kind: 'chat', agent: 'claude' }],
  surfaces: ['chat'],
  defaultSurface: 'chat',
  terminal: { options: {} },
  structured: { options: {} },
  catalog: { origin: 'unknown' }
}

describe('/model in the command box', () => {
  it('reads the model name typed after /model', () => {
    expect(modelCommandQuery('model')).toBe('')
    expect(modelCommandQuery('model  fab ')).toBe('fab')
    expect(modelCommandQuery('MODEL Opus')).toBe('Opus')
    expect(modelCommandQuery('models')).toBeNull()
    expect(modelCommandQuery('recap')).toBeNull()
  })

  it('adds /model only to the command box, once', () => {
    expect(withForcaModelRow([], false)).toEqual([])
    expect(withForcaModelRow([], true).map((row) => row.name)).toEqual(['model'])
    const own = [{ name: 'model', description: 'the agent’s own' }]
    expect(withForcaModelRow(own, true)).toBe(own)
  })

  it('knows the command box by the session it noted', () => {
    noteCommandBoxSession('box-1')
    expect(isCommandBoxSession({ sessionId: 'box-1' })).toBe(true)
    expect(isCommandBoxSession({ sessionId: 'chat-1' })).toBe(false)
    expect(isCommandBoxSession(undefined)).toBe(false)
  })

  it('lists the models matching the typed name, the current one marked', () => {
    const [first, second] = commandBoxModelChoices(CLAUDE)
    const all = commandBoxModelRows(CLAUDE, '', { agent: 'claude', model: second.id })
    expect(all.length).toBe(commandBoxModelChoices(CLAUDE).length)
    expect(all.filter((row) => row.current).map((row) => row.model.id)).toEqual([second.id])
    const typed = first.label.slice(0, 3).toLowerCase()
    expect(commandBoxModelRows(CLAUDE, typed, null).map((row) => row.model.id)).toContain(first.id)
    expect(commandBoxModelRows(undefined, '', null)).toEqual([])
  })
})
