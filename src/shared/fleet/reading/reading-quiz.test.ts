import { describe, expect, it } from 'vitest'
import {
  buildQuizPrompt,
  fitQuizSections,
  parseQuizReply,
  QUIZ_INPUT_CHARS,
  type QuizSection
} from './reading-quiz'

const SECTIONS: QuizSection[] = [
  { id: 'lead', heading: '', text: 'Ada Lovelace was a mathematician.' },
  { id: 'b7', heading: 'Legacy', text: 'Her notes hold the first program.' }
]

const reply = (questions: unknown[]): string =>
  `Here you go:\n\`\`\`json\n${JSON.stringify({ questions })}\n\`\`\``

describe('Test me questions', () => {
  it('marks each section for the model and gives every section a fair share', () => {
    const prompt = buildQuizPrompt({ pageId: 'p', title: 'Ada', lang: 'en', sections: SECTIONS })
    expect(prompt).toMatch(/^Write 4 multiple-choice questions/)
    expect(prompt).toContain('[S1] Introduction\nAda Lovelace was a mathematician.')
    expect(prompt).toContain('[S2] Legacy\nHer notes')
    expect(prompt).toContain('(en)')
    const long = Array.from({ length: 10 }, (_, index) => ({
      id: `s${index}`,
      heading: `H${index}`,
      text: 'x'.repeat(5000)
    }))
    const fitted = fitQuizSections(long)
    expect(fitted).toHaveLength(10)
    expect(fitted.reduce((sum, section) => sum + section.text.length, 0)).toBeLessThanOrEqual(
      QUIZ_INPUT_CHARS
    )
  })

  it('keeps sound questions, finds their section, and keeps the right answer right', () => {
    const questions = parseQuizReply(
      reply([
        {
          q: 'What do her notes hold?',
          options: ['The first program', 'A poem', 'A map'],
          answer: 0,
          why: 'The text says so.',
          section: 'S2'
        },
        {
          q: 'What was Ada?',
          options: ['A painter', 'A mathematician', 'A sailor', 'A queen'],
          answer: '1',
          why: 'She was a mathematician.',
          section: 'S9'
        }
      ]),
      SECTIONS
    )
    expect(questions).toHaveLength(2)
    expect(questions?.[0].options[questions[0].answer]).toBe('The first program')
    expect(questions?.[0].sectionId).toBe('b7')
    expect(questions?.[1].options[questions[1].answer]).toBe('A mathematician')
    expect(questions?.[1].sectionId).toBe('')
    expect([...(questions?.[1].options ?? [])].sort()).toEqual([
      'A mathematician',
      'A painter',
      'A queen',
      'A sailor'
    ])
  })

  it('drops broken questions, and gives up below two', () => {
    const good = { q: 'Who was Ada?', options: ['A', 'B', 'C'], answer: 2, why: '' }
    const bad = [
      { q: 'Too few?', options: ['A', 'B'], answer: 0 },
      { q: 'Answer out of range?', options: ['A', 'B', 'C'], answer: 3 },
      { q: 'Same options?', options: ['A', 'a', 'C'], answer: 0 },
      { q: 'Empty option?', options: ['A', '', 'C'], answer: 0 },
      { q: 'No', options: ['A', 'B', 'C'], answer: 0 }
    ]
    expect(parseQuizReply(reply([good, ...bad]), SECTIONS)).toBeNull()
    const other = { ...good, q: 'What did Ada write?' }
    expect(parseQuizReply(reply([good, good, ...bad]), SECTIONS)).toBeNull()
    expect(parseQuizReply(reply([good, other, ...bad]), SECTIONS)).toHaveLength(2)
    expect(parseQuizReply('not json', SECTIONS)).toBeNull()
    expect(parseQuizReply('{"questions": "none"}', SECTIONS)).toBeNull()
  })
})
