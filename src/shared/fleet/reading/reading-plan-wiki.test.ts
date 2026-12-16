import { describe, expect, it } from 'vitest'
import { buildReadingPlanPrompt } from './reading-plan'
import { checkReadingPlan, parseReadingPlan } from './reading-plan-check'

const blocks = ['b0', 'b1', 'b2', 'b3', 'b4'].map((id) => ({ id, kind: 'para' as const }))

const request = {
  pageId: 'p',
  url: 'https://en.wikipedia.org/wiki/Ada_Lovelace',
  title: 'Ada Lovelace',
  blocks: [{ id: 'b0', kind: 'para' as const, head: 'Ada', length: 3 }]
}

describe('wiki plans (fleet/plans/wikipedia.md, step 2)', () => {
  it('asks for the wiki parts only on a wiki page', () => {
    expect(buildReadingPlanPrompt({ ...request, wiki: true })).toContain('"questions"')
    expect(buildReadingPlanPrompt(request)).not.toContain('"questions"')
  })

  it('is a wiki plan on a wiki page, whatever shape the reply names', () => {
    const plan = parseReadingPlan('{"shape":"article","summary":[]}', blocks, 'wiki')
    expect(plan?.shape).toBe('wiki')
    expect(parseReadingPlan('{"shape":"nonsense"}', blocks, 'wiki')?.shape).toBe('wiki')
  })

  it('keeps questions that are answered by shown blocks, at most 5, once each', () => {
    const plan = checkReadingPlan(
      {
        shape: 'wiki',
        hide: ['b4'],
        questions: [
          { q: 'Who was she?', a: 'An English mathematician.', from: ['b2', 'b0', 'b0'] },
          { q: 'who was she?', a: 'Asked twice.', from: ['b1'] },
          { q: 'No answer?', a: '', from: ['b1'] },
          { q: 'From nowhere?', a: 'Made up.', from: ['b99'] },
          { q: 'From a hidden block?', a: 'Hidden.', from: ['b4'] },
          ...[1, 2, 3, 4, 5].map((n) => ({ q: `Q${n}?`, a: `A${n}.`, from: ['b1'] }))
        ],
        timeline: [
          { date: '1815', text: 'Born in London', from: 'b0' },
          { date: '1843', text: 'Publishes the notes', from: ['b99', 'b3'] },
          { date: '', text: 'No date', from: 'b1' }
        ]
      },
      blocks
    )
    expect(plan?.questions).toEqual([
      { q: 'Who was she?', a: 'An English mathematician.', from: ['b0', 'b2'] },
      { q: 'Q1?', a: 'A1.', from: ['b1'] },
      { q: 'Q2?', a: 'A2.', from: ['b1'] },
      { q: 'Q3?', a: 'A3.', from: ['b1'] },
      { q: 'Q4?', a: 'A4.', from: ['b1'] }
    ])
    expect(plan?.timeline).toEqual([
      { date: '1815', text: 'Born in London', from: 'b0' },
      { date: '1843', text: 'Publishes the notes', from: 'b3' }
    ])
  })

  it('drops wiki parts from plans of other shapes', () => {
    const plan = checkReadingPlan(
      { shape: 'article', questions: [{ q: 'Q?', a: 'A.', from: ['b0'] }] },
      blocks
    )
    expect(plan?.questions).toBeUndefined()
  })
})
