import { describe, expect, it } from 'vitest'
import { buildSessionRecapPrompt, parseSessionRecapAnswer } from './session-recap-prompt'
import type { SessionRecapFacts } from './session-recap-types'

const facts: SessionRecapFacts = {
  files: [],
  added: 0,
  removed: 0,
  agents: [],
  now: null,
  working: false,
  partial: false,
  at: 0
}

describe('session recap title', () => {
  it('asks for a title only when the chat may be renamed', () => {
    expect(buildSessionRecapPrompt({ events: 'x', facts })).not.toContain('"title"')
    const prompt = buildSessionRecapPrompt({
      events: 'x',
      facts,
      title: { current: 'Asana ticket run', style: 'Use 2 to 4 words.' }
    })
    expect(prompt).toContain('"title": string')
    expect(prompt).toContain('<current_title>\nAsana ticket run\n</current_title>')
    expect(prompt).toContain('Use 2 to 4 words.')
  })

  it('reads the title from the answer when there is one', () => {
    expect(parseSessionRecapAnswer('{"headline":"Done.","title":"Transfer-out repair"}')).toEqual({
      headline: 'Done.',
      done: [],
      now: null,
      needsYou: null,
      title: 'Transfer-out repair'
    })
    expect(parseSessionRecapAnswer('{"headline":"Done."}')).not.toHaveProperty('title')
  })
})
