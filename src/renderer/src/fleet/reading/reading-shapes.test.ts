import { describe, expect, it } from 'vitest'
import type { ReadingPlan } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'
import { arrangeReading, type ReadingArrangement } from './reading-arrange'

let next = 0
function block(kind: ReadingBlock['kind'], text: string, extra: Partial<ReadingBlock> = {}) {
  const made: ReadingBlock = { id: `b${next++}`, kind, text, top: 0, ...extra }
  return made
}

function article(blocks: ReadingBlock[]): ReadingArticle {
  return {
    url: 'https://example.com/page',
    title: 'Page',
    byline: '',
    siteName: '',
    published: '',
    lang: 'en',
    dir: 'ltr',
    scrollY: 0,
    words: 500,
    blocks
  }
}

const EMPTY_PLAN = { summary: [], outline: [], lift: [], fold: [], hide: [], checklist: [] }

/** The rows as ids, with folds as "fold:<label or hint>[ids]". */
function rowIds(arrangement: ReadingArrangement): string[] {
  return arrangement.rows.map((row) =>
    row.kind === 'block'
      ? row.block.id
      : `fold:${row.label || row.hint}[${row.blocks.map((item) => item.id).join(',')}]`
  )
}

describe('product shape', () => {
  next = 0
  const intro = block('para', 'The best phone of the year, with a calm screen.')
  const price = block('para', 'From $999*')
  const spec = block('table', 'Small specs', { rows: [['Weight', '170 g']], header: false })
  const pros = block('heading', 'Pros', { level: 3 })
  const prosList = block('list', '', { items: ['Battery', 'Screen'] })
  const compare = block('table', 'All models', {
    rows: [
      ['Model', 'Price', 'Storage'],
      ['Air', '$999', '128 GB'],
      ['Pro', '$1,299', '256 GB']
    ]
  })
  const badge = block('para', 'Free shipping on all orders')
  const note = block('para', '* Price with trade-in; shipping extra.')
  const doubleNote = block('para', '** Only in some countries.')
  const page = article([intro, price, spec, pros, prosList, compare, badge, note, doubleNote])

  it('builds a local card, lifts the biggest table and folds the other one', () => {
    const local = arrangeReading(page, null, 'product')
    expect(local.top?.kind).toBe('product')
    if (local.top?.kind !== 'product') {
      return
    }
    expect(local.top.table?.id).toBe(compare.id)
    // The "*" note goes with the "$999*" price; the "**" note does not.
    expect(local.top.prices).toEqual([{ block: price, notes: [note] }])
    expect(local.top.pros.map((item) => item.id)).toEqual([pros.id, prosList.id])
    expect(rowIds(local)).toEqual([
      intro.id,
      `fold:Small specs[${spec.id}]`,
      badge.id,
      doubleNote.id
    ])
  })

  it('follows the plan: its table, prices, card and clutter', () => {
    const plan: ReadingPlan = {
      ...EMPTY_PLAN,
      shape: 'product',
      table: spec.id,
      prices: [{ id: price.id, notes: [doubleNote.id] }],
      glance: [intro.id],
      hide: [badge.id]
    }
    const planned = arrangeReading(page, plan, 'product')
    if (planned.top?.kind !== 'product') {
      throw new Error('no product top')
    }
    expect(planned.top.table?.id).toBe(spec.id)
    expect(planned.top.prices[0]?.notes.map((item) => item.id)).toEqual([doubleNote.id])
    expect(planned.top.glance.map((item) => item.id)).toEqual([intro.id])
    // The plan gave no pros, so the page's own "Pros" list is still lifted.
    expect(planned.top.pros).toHaveLength(2)
    expect(rowIds(planned)).toEqual([`fold:All models[${compare.id}]`, note.id])
  })
})

describe('paper shape', () => {
  next = 0
  const abstractHead = block('heading', 'Abstract', { level: 2 })
  const abstract = block('para', 'We show that calm pages help readers.')
  const intro = block('heading', '1 Introduction', { level: 2 })
  const fig1 = block('figure', 'Figure 1: Setup', { src: 'https://example.com/1.png' })
  const result = block('para', 'Readers finished 30% more pages.')
  const fig2 = block('figure', 'Figure 2: Results')
  const refs = block('heading', 'References', { level: 2 })
  const ref1 = block('list', '', { items: ['[1] A. Author. A paper.'] })
  const appendix = block('heading', 'Appendix A: Proofs', { level: 2 })
  const proof = block('para', 'Proof of the lemma.')
  const page = article([abstractHead, abstract, intro, fig1, result, fig2, refs, ref1, appendix])
  page.blocks.push(proof)

  it('boxes the abstract, strips the figures and folds references and appendices locally', () => {
    const local = arrangeReading(page, null, 'paper')
    if (local.top?.kind !== 'paper') {
      throw new Error('no paper top')
    }
    expect(local.top.abstract.map((item) => item.id)).toEqual([abstractHead.id, abstract.id])
    expect(local.top.figures.map((item) => item.id)).toEqual([fig1.id, fig2.id])
    expect(local.outlinePinned).toBe(true)
    expect(rowIds(local)).toEqual([
      intro.id,
      fig1.id,
      result.id,
      fig2.id,
      `fold:References[${refs.id},${ref1.id}]`,
      `fold:Appendix A: Proofs[${appendix.id},${proof.id}]`
    ])
  })

  it('shows the key result again and keeps it in the text, with the glossary', () => {
    const plan: ReadingPlan = {
      ...EMPTY_PLAN,
      shape: 'paper',
      summary: [{ text: 'Said by the abstract already.', from: [result.id] }],
      abstract: [abstract.id],
      keyResult: [result.id],
      figures: [fig2.id],
      glossary: [{ term: 'Calm page', text: 'A page with nothing moving.', from: abstract.id }]
    }
    const planned = arrangeReading(page, plan, 'paper')
    if (planned.top?.kind !== 'paper') {
      throw new Error('no paper top')
    }
    expect(planned.top.keyResult.map((item) => item.id)).toEqual([result.id])
    expect(rowIds(planned)).toContain(result.id)
    // The page's own "Abstract" heading goes into the box with the plan's abstract.
    expect(planned.top.abstract.map((item) => item.id)).toEqual([abstractHead.id, abstract.id])
    expect(rowIds(planned)).not.toContain(abstractHead.id)
    expect(planned.top.figures.map((item) => item.id)).toEqual([fig2.id])
    expect(planned.top.glossary).toHaveLength(1)
    // The abstract says what a summary would.
    expect(planned.summary).toEqual([])
  })
})

describe('news shape', () => {
  next = 0
  const lede = block('para', 'The old bridge closed on Monday after cracks were found.')
  const quote = block('quote', '"We will not take any risks," the mayor said.')
  const event = block('para', 'On Sunday at 9:40, a jogger saw the first crack.')
  const related = block('para', 'Read more: other bridges in the city')
  const page = article([lede, quote, event, related])

  it('draws quotes as pull quotes locally, and adds facts and a timeline from the plan', () => {
    const local = arrangeReading(page, null, 'news')
    expect(local.top).toBeNull()
    expect(local.rows.find((row) => row.kind === 'block' && row.pull)).toMatchObject({
      block: quote
    })
    const plan: ReadingPlan = {
      ...EMPTY_PLAN,
      shape: 'news',
      summary: [{ text: 'Facts say it.', from: [lede.id] }],
      facts: [{ text: 'The bridge closed Monday.', from: [lede.id] }],
      timeline: [
        { date: 'Sunday 9:40', from: event.id },
        { date: 'Monday', text: 'Bridge closed', from: lede.id }
      ],
      pullQuotes: [event.id],
      hide: [related.id]
    }
    const planned = arrangeReading(page, plan, 'news')
    if (planned.top?.kind !== 'news') {
      throw new Error('no news top')
    }
    expect(planned.top.facts).toHaveLength(1)
    // An event with a date only shows the start of its block.
    expect(planned.top.timeline[0]?.source).toBe(event.text)
    expect(planned.summary).toEqual([])
    const pulled = planned.rows.filter((row) => row.kind === 'block' && row.pull)
    expect(pulled.map((row) => (row.kind === 'block' ? row.block.id : ''))).toEqual([event.id])
    expect(rowIds(planned)).toEqual([lede.id, quote.id, event.id])
  })

  it('leaves other shapes without top parts', () => {
    expect(arrangeReading(page, null, 'article').top).toBeNull()
    expect(arrangeReading(page, null, 'plain').rows.some((row) => row.kind === 'fold')).toBe(false)
  })
})
