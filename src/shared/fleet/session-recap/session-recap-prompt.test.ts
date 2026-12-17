import { describe, expect, it } from 'vitest'
import {
  buildSessionRecapCatchUpPrompt,
  buildSessionRecapPrompt,
  buildSessionRecapSideQuestion,
  parseSessionRecapAnswer
} from './session-recap-prompt'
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
      goal: null,
      done: [],
      problems: [],
      now: null,
      needsYou: null,
      title: 'Transfer-out repair'
    })
    expect(parseSessionRecapAnswer('{"headline":"Done."}')).not.toHaveProperty('title')
  })
})

describe('session recap focus', () => {
  it('asks for the goal, outcomes and problems, not the agent steps', () => {
    const prompt = buildSessionRecapPrompt({ events: 'x', facts })
    expect(prompt).toContain('"goal": string | null')
    expect(prompt).toContain('"problems": string[]')
    expect(prompt).toContain('Do not list searches, file reads, commands run or tools used.')
  })

  it("uses Claude Code's recap wording in both prompts", () => {
    for (const prompt of [
      buildSessionRecapPrompt({ events: 'x', facts }),
      buildSessionRecapCatchUpPrompt({ events: 'x', facts })
    ]) {
      expect(prompt).toContain(
        'Skip root-cause narrative, fix internals, secondary to-dos, and em-dash tangents.'
      )
    }
    expect(buildSessionRecapPrompt({ events: 'x', facts })).toContain(
      'Lead with the overall goal and current task, then the one next action.'
    )
  })

  it('keeps the since-you-left recap short: 3 results, no housekeeping, open problems only', () => {
    const prompt = buildSessionRecapCatchUpPrompt({ events: 'x', facts })
    expect(prompt).toContain('headline: under 25 words')
    expect(prompt).toContain('done: up to 3 results')
    expect(prompt).toContain('Skip housekeeping (commits, pushes')
    expect(prompt).toContain('only problems still open')
  })

  it('gives the away recap the chat background', () => {
    const prompt = buildSessionRecapCatchUpPrompt({
      events: 'TOOL Grep: parent space',
      facts,
      background: 'USER: Make new pages land in the space you opened them from'
    })
    expect(prompt).toContain('<background>\nUSER: Make new pages land')
    expect(prompt).toContain('"problems": string[]')
  })

  it('reads goal and problems, and keeps them empty when missing', () => {
    expect(
      parseSessionRecapAnswer(
        '{"headline":"H","goal":"G","done":["a"],"problems":["p1","p2"],"now":null}'
      )
    ).toMatchObject({ goal: 'G', done: ['a'], problems: ['p1', 'p2'] })
    expect(parseSessionRecapAnswer('{"headline":"H"}')).toMatchObject({ goal: null, problems: [] })
  })
})

describe('side question recap', () => {
  it('asks the chat about its whole conversation, with no event log', () => {
    const question = buildSessionRecapSideQuestion({ facts })
    expect(question).toContain('Recap this conversation so far')
    expect(question).toContain('"now": string | null')
    expect(question).not.toContain('<events_while_away>')
    expect(question).toContain('Lead with the overall goal and current task')
  })

  it('marks what happened while the user was away', () => {
    const question = buildSessionRecapSideQuestion({ facts, away: { events: 'TOOL Edit: a.ts' } })
    expect(question).toContain('The user stepped away and is coming back.')
    expect(question).toContain('<events_while_away>\nTOOL Edit: a.ts\n</events_while_away>')
    expect(question).not.toContain('"needsYou"')
  })
})
