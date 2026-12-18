// Forca fork only: a fake `claude -p` for the product, paper, news and how-to shapes
// (fleet/plans/reading-mode.md, steps 3 and 4). It logs the prompt and answers by the page title
// with a fixed plan built from the real block ids in the prompt, after a short wait so the test can
// watch the local view first. No model is called. The "Aurora X1" page fails, like a model that
// is down.
const fs = require('node:fs')

const [log, ...args] = process.argv.slice(2)

if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write('2.1.280 (Claude Code)\n')
  process.exit(0)
}

let prompt = ''
process.stdin.setEncoding('utf8')
process.stdin.on('data', (chunk) => {
  prompt += String(chunk)
})

function productPlan(find, one) {
  return {
    shape: 'product',
    summary: [],
    outline: [],
    table: one('table', 'Compare Aurora models'),
    prices: [
      { id: one('para', 'Price: $249'), notes: [one('para', '* Price includes VAT')] },
      { id: one('para', '$21/mo'), notes: [one('para', '0% APR financing')] }
    ],
    glance: [one('list', 'Up to 40 hours')],
    pros: [one('heading', 'Pros'), one('list', 'Very long battery'), one('heading', 'Cons')].concat(
      [one('list', 'No wireless charging')]
    ),
    lift: [],
    fold: [{ ids: [one('para', 'Customers also bought')], label: 'Customers also bought' }],
    hide: [
      ...find('para', 'Bestseller'),
      one('para', 'newsletter'),
      one('para', '4.6 out of 5')
    ].concat([one('heading', 'Reviews'), 'b9999']),
    checklist: []
  }
}

function paperPlan(find, one, blocks) {
  return {
    shape: 'paper',
    summary: [],
    outline: blocks.filter((b) => b.kind === 'heading').map((b) => ({ id: b.id, label: b.head })),
    abstract: [one('para', 'Long-form reading on screens')],
    keyResult: [one('para', 'finished 31% more pages')],
    figures: find('figure', 'Figure'),
    glossary: [
      {
        term: 'Reading speed',
        text: 'Words read per minute while keeping at least 70% recall.',
        from: one('para', 'We measure reading speed')
      },
      {
        term: 'Calm condition',
        text: 'The interface with no banners, ads or pop-ups.',
        from: one('para', 'Long-form reading on screens')
      },
      { term: 'Ghost term', text: 'Points at a block that is not there.', from: 'b9999' }
    ],
    lift: [],
    fold: [
      { ids: [one('heading', 'References'), one('list', '[1] A. Author')], label: 'References' }
    ],
    hide: [],
    checklist: []
  }
}

function howtoPlan(find, one, blocks) {
  return {
    shape: 'howto',
    summary: [],
    outline: blocks.filter((b) => b.kind === 'heading').map((b) => ({ id: b.id, label: b.head })),
    lift: [one('list', '500 g bread flour')],
    fold: [],
    hide: [one('para', 'Pin this recipe')],
    checklist: find('para', 'Step ')
  }
}

function newsPlan(find, one) {
  return {
    shape: 'news',
    summary: [],
    outline: [],
    facts: [
      {
        text: 'The city closed the Old Harbor Bridge on Monday.',
        from: [one('para', 'The city closed')]
      },
      {
        text: 'Engineers found cracks in two steel supports.',
        from: [one('para', 'second crack')]
      },
      {
        text: 'About 30,000 daily drivers must take other routes.',
        from: [one('para', 'The city closed')]
      },
      { text: 'It stays closed until at least April 15.', from: [one('para', 'April 15')] }
    ],
    timeline: [
      {
        date: 'Sat, Mar 1',
        text: 'A jogger reports a crack',
        from: one('para', 'a jogger reported')
      },
      {
        date: 'Sun, Mar 2',
        text: 'Engineers find a second crack',
        from: one('para', 'second crack')
      },
      {
        date: 'Mon, Mar 3, 6 a.m.',
        text: 'Police close the bridge',
        from: one('para', 'police closed')
      },
      { date: 'Apr 15', from: one('para', 'April 15') }
    ],
    pullQuotes: [one('quote', 'We will not take any risks')],
    lift: [],
    fold: [],
    hide: [
      one('para', 'Share this story'),
      one('para', 'LIVE: Follow'),
      one('para', 'Related: Five bridges'),
      one('para', 'Read more:'),
      one('para', 'Advertisement')
    ],
    checklist: []
  }
}

// fleet/plans/wikipedia.md, step 2. It names the article shape on purpose: a wiki page is a wiki
// whatever the reply says.
function wikiPlan(one) {
  return {
    shape: 'article',
    summary: [
      {
        text: 'Ada Lovelace was an English mathematician who saw what computers could become.',
        from: [one('para', 'Augusta Ada King')]
      }
    ],
    questions: [
      {
        q: 'Why is she famous?',
        a: 'She saw that the machine could do more than calculate.',
        from: [one('para', 'She was the first to see')]
      },
      {
        q: 'Who did she work with?',
        a: 'Charles Babbage, on his machine.',
        from: [one('para', 'Augusta Ada King')]
      }
    ],
    timeline: [
      { date: '1815', text: 'Born in London', from: one('para', 'Early life 1.') },
      { date: '1843', text: 'Publishes her notes', from: one('para', 'The notes ran longer') }
    ],
    outline: [],
    lift: [],
    fold: [],
    hide: [],
    checklist: []
  }
}

process.stdin.on('end', () => {
  fs.appendFileSync(log, `${JSON.stringify({ args, prompt })}\n`)
  // A claim check (fleet/plans/wikipedia.md, step 4): "supported", quoting the first sentence of
  // source 1 word for word.
  if (prompt.startsWith('Check one claim')) {
    const source = /Source 1: [^\n]*\n<<<\n([\s\S]*?)\n>>>/.exec(prompt)?.[1] ?? ''
    const quote = (/[^.!?]+[.!?]/.exec(source)?.[0] ?? '').trim()
    process.stdout.write(
      JSON.stringify({ verdict: 'supported', source: 1, quote, why: 'The source says the same.' })
    )
    return
  }
  // A ✦ Ask answer about a reading view cites the "Legacy" section by its mark (step 4).
  if (prompt.startsWith('You answer questions inside')) {
    const content = prompt.slice(prompt.indexOf('Content:'))
    const mark = /^#+ Legacy \[§(\d+)\]$/m.exec(content)?.[1]
    process.stdout.write(`Her legacy is told near the end${mark ? ` [§${mark}]` : ''}.\n`)
    return
  }
  // "Test me" for a wiki article (fleet/plans/wikipedia.md, step 6): two questions; the first one's
  // answer comes from the section marked "Legacy".
  if (prompt.startsWith('Write ') && prompt.includes('multiple-choice questions')) {
    const legacy = /^\[(S\d+)\] Legacy$/m.exec(prompt)?.[1] ?? 'S1'
    process.stdout.write(
      JSON.stringify({
        questions: [
          {
            q: 'What did Ada see in the machine?',
            options: ['Uses beyond calculation', 'Only faster sums', 'A way to weave cloth'],
            answer: 0,
            why: 'The article says she saw uses beyond calculation.',
            section: legacy
          },
          {
            q: 'Who built the machine?',
            options: ['Charles Babbage', 'Ada herself', 'Lord Byron'],
            answer: 0,
            why: 'It was Babbage who built it.',
            section: 'S1'
          }
        ]
      })
    )
    return
  }
  // "Simpler" for a wiki section (fleet/plans/wikipedia.md, step 3): plain paragraphs.
  if (prompt.startsWith('Rewrite ')) {
    const part = /the section "([^"]+)"/.exec(prompt)?.[1] ?? 'the introduction'
    process.stdout.write(
      `Here is a simpler version:\n\nIn simple words, ${part} tells how Ada grew up.\n\nShe liked numbers a lot.\n`
    )
    return
  }
  const lines = prompt.split('\n')
  const title = (lines.find((line) => line.startsWith('Title: ')) ?? '').slice(7)
  if (title.includes('Aurora X1')) {
    process.stderr.write('stub: the model is down\n')
    process.exit(1)
  }
  const blocks = lines
    .map((line) => /^(b\d+) \| (\w+) \| (\d+) \| (.*)$/.exec(line))
    .filter(Boolean)
    .map((match) => ({ id: match[1], kind: match[2], head: match[4] }))
  const find = (kind, word) =>
    blocks.filter((b) => b.kind === kind && b.head.includes(word)).map((b) => b.id)
  const one = (kind, word) => find(kind, word)[0] ?? 'b9999'
  const plan = title.includes('Aurora X2')
    ? productPlan(find, one)
    : title.includes('Calm Interfaces')
      ? paperPlan(find, one, blocks)
      : title.includes('Old Harbor Bridge')
        ? newsPlan(find, one)
        : title.includes('Ada Lovelace')
          ? wikiPlan(one)
          : title.includes('Harbor Loaf')
            ? howtoPlan(find, one, blocks)
            : null
  if (!plan) {
    process.stdout.write('I could not decide.\n')
    return
  }
  setTimeout(() => process.stdout.write(`${JSON.stringify(plan)}\n`), 2500)
})
