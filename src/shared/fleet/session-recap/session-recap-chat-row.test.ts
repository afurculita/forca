import { describe, expect, it } from 'vitest'
import {
  parseSessionRecapChatText,
  sessionRecapChatText,
  type SessionRecapChatRow
} from './session-recap-chat-row'

const ROW: SessionRecapChatRow = {
  headline: 'Added the safe-URL check.',
  goal: null,
  done: ['Only same-site paths pass', 'Removed a helper'],
  problems: [],
  files: 3,
  added: 131,
  removed: 21,
  agents: 1,
  prompts: 2,
  since: Date.parse('2026-12-15T09:12:00.000Z')
}

describe('session recap chat row', () => {
  it('reads back what it wrote, and stays readable', () => {
    const text = sessionRecapChatText(ROW)
    expect(text).toBe(
      [
        'Recap since you left',
        'Added the safe-URL check.',
        '- Only same-site paths pass',
        '- Removed a helper',
        'Files: 3 (+131 −21) · Subagents: 1 · Prompts: 2 · Since: 2026-12-15T09:12:00.000Z'
      ].join('\n')
    )
    expect(parseSessionRecapChatText(text)).toEqual(ROW)
  })

  it('reads back a recap you asked for under its own title', () => {
    const asked = { ...ROW, asked: true as const }
    const text = sessionRecapChatText(asked)
    expect(text.split('\n')[0]).toBe('Recap you asked for')
    expect(parseSessionRecapChatText(text)).toEqual(asked)
  })

  it('keeps a facts-only recap, and folds model newlines into one line', () => {
    const factsOnly = { ...ROW, headline: null, done: [] }
    expect(parseSessionRecapChatText(sessionRecapChatText(factsOnly))).toEqual(factsOnly)
    const messy = { ...ROW, headline: 'Two\nlines', done: ['a\n b'] }
    expect(parseSessionRecapChatText(sessionRecapChatText(messy))).toMatchObject({
      headline: 'Two lines',
      done: ['a b']
    })
  })

  it('reads back the goal and the problems', () => {
    const full = {
      ...ROW,
      goal: 'Stop links from opening outside pages',
      problems: ['The old check let file links through; fixed by checking the scheme first']
    }
    const text = sessionRecapChatText(full)
    expect(text).toContain('\nGoal: Stop links from opening outside pages\n')
    expect(text).toContain('\n! The old check let file links through')
    expect(parseSessionRecapChatText(text)).toEqual(full)
  })

  it('reads a row saved before goals and problems existed', () => {
    const old = sessionRecapChatText({ ...ROW, goal: undefined, problems: undefined })
    expect(parseSessionRecapChatText(old)).toEqual(ROW)
  })

  it('ignores other text', () => {
    expect(parseSessionRecapChatText('Recap since you left\nno stats')).toBeNull()
    expect(parseSessionRecapChatText('hello')).toBeNull()
  })
})
