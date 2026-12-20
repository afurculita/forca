import { describe, expect, it } from 'vitest'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import {
  commandBoxModelChoices,
  commandBoxModelFor,
  commandBoxPickFor
} from './command-box-model-pick'

function claude(saved?: string): AgentPickerEntry {
  return {
    agent: 'claude',
    label: 'Claude',
    rows: [{ kind: 'chat', agent: 'claude' }],
    surfaces: ['chat'],
    defaultSurface: 'chat',
    terminal: { options: {} },
    structured: { options: {}, ...(saved ? { model: saved } : {}) },
    catalog: { origin: 'unknown' }
  }
}

describe('command box model pick', () => {
  it('lists the models the agent offers, without legacy ones', () => {
    const labels = commandBoxModelChoices(claude()).map((model) => model.label)
    expect(labels.length).toBeGreaterThan(1)
    expect(labels.some((label) => /opus/i.test(label))).toBe(true)
  })

  it('shows the pick for this task, else the saved model', () => {
    const models = commandBoxModelChoices(claude())
    const [first, second] = models
    expect(commandBoxModelFor(claude(first.id), null)?.id).toBe(first.id)
    expect(commandBoxModelFor(claude(first.id), { agent: 'claude', model: second.id })?.id).toBe(
      second.id
    )
    // A pick for another agent does not change this one.
    expect(commandBoxModelFor(claude(first.id), { agent: 'codex', model: second.id })?.id).toBe(
      first.id
    )
  })

  it('hands the pick only to its own agent', () => {
    expect(commandBoxPickFor('claude', { agent: 'claude', model: 'fable' })).toBe('fable')
    expect(commandBoxPickFor('codex', { agent: 'claude', model: 'fable' })).toBeNull()
    expect(commandBoxPickFor('claude', null)).toBeNull()
  })
})
